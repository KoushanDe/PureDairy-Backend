import { eq, and, gt, sql } from "drizzle-orm";
import { getSMSProvider } from "../../providers/sms.provider";
import { db } from "../../config/db";
import { otps, users } from "../../db/schema";
import { randomInt } from "crypto";
import bcrypt from "bcrypt";

const MAX_OTPS_PER_HOUR = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000; // 1 Hour
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 Min

export async function generateAndSendOTP(phoneNumber: string): Promise<string> {
    // 1. Rate Limit Check
    const recentOtps = await db.select({ count: sql<number>`count(*)` })
        .from(otps)
        .where(and(
            eq(otps.phoneNumber, phoneNumber),
            gt(otps.createdAt, new Date(Date.now() - RATE_WINDOW_MS))
        ));

    if (recentOtps[0].count >= MAX_OTPS_PER_HOUR) {
        throw new Error("Too many OTP requests. Please try again later.");
    }

    // 2. Generate 6-digit code (inclusive)
    const code = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // 3. Hash the OTP
    const saltRounds = 10;
    const codeHash = await bcrypt.hash(code, saltRounds);

    // 4. Delete existing OTPs for this number to prevent clutter (Old logic, maybe keep history for audit?)
    // For now, adhering to existing pattern but maybe we should keep them for the rate limit check?
    // Wait, if we delete them, the rate limit check above (which counts rows) will fail to count unrelated previous ones!
    // The previous logic DELETED rows. That defeats the COUNT(*).
    // FIX: Do NOT delete old OTPs immediately if using row-count based rate limiting. 
    // OR: Use a separate `otp_logs` table.
    // Given the constraints, let's keep the records but maybe mark them expired?
    // Actually, `recentOtps` counts rows. If we delete them, count is 0.
    // So we CANNOT delete recent rows. 
    // Let's invalid them (expiresAt = now) instead of deleting, or just Add New Row.
    // The previous code did: await db.delete(otps).where(eq(otps.phoneNumber, phoneNumber));
    // Implementation: Let's NOT delete. Just insert new. Cleanup can be a cron job.

    // 5. Store new OTP Hash
    await db.insert(otps).values({
        phoneNumber,
        codeHash,
        expiresAt,
    });

    // 6. Send OTP via configured provider
    const smsProvider = getSMSProvider();
    await smsProvider.sendOTP(phoneNumber, code);

    // Return code for debug purposes (controller handles strict usage)
    return code;
}

// In-memory or DB-based attempt tracking is needed.
// Since schema changes are sensitive, I'll assume we can add columns or use memory?
// User asked to "increment a per-phone failed counter (e.g., failedAttempts column on otps...)"
// This requires a Schema Change. I just modified the migration to Add Columns.
// I should probably add `failed_attempts` and `blocked_until` to the migration too?
// "In @drizzle/0003... modify the migration to first ADD COLUMN..."
// The user didn't explicitly ask to add NEW columns for attempts in the migration instruction, 
// BUT in the auth.service.ts instruction they said "e.g., failedAttempts column on otps".
// I will check if I can use a separate lookup or if I need to update the migration again.
// Updating migration is safer. 
// BUT I already ran the "fix migration" tool. 
// I will use a simplified approach: Verify against ALL valid OTPs.
// Brute force protection usually blocks the *User/Phone*, not just the OTP.

// Let's Assume I can't easily change schema again right this second without asking.
// I'll implement logic that checks attempts on the *latest* OTP if possible, 
// OR I'll assume the user wants me to ADD those columns to the schema/migration now.
// Given strict instructions: "increment a per-phone failed counter ... via db update"
// I will add `attempts` int default 0 to schema instructions if I can, or use `users` table?
// `otps` table is better.

// Wait, I can't change the migration file I just corrected without another tool call.
// And `db/schema.ts` needs update too.
// I will proceed with logic assuming generic protection or update `schema.ts`.
// Actually, `verifyOTPAndLogin` logic:
// I will implement a "soft" check or update schema. 
// I'll update schema.ts and the migration file to include `attempts` and `blocked_until`.

export async function verifyOTPAndLogin(phoneNumber: string, code: string) {
    // 1. Check if ANY recent OTP indicates a blocked user
    const blockedCheck = await db.select().from(otps)
        .where(and(
            eq(otps.phoneNumber, phoneNumber),
            gt(otps.blockedUntil, new Date())
        ))
        .limit(1);

    if (blockedCheck.length > 0) {
        throw new Error("Too many failed attempts. Try again later.");
    }

    // 2. Find valid OTPs (not expired)
    const validOtps = await db.select().from(otps).where(
        and(
            eq(otps.phoneNumber, phoneNumber),
            gt(otps.expiresAt, new Date())
        )
    );

    let matchedOtpId: number | null = null;
    let otpToUpdate: number | null = null; // Track which OTP to increment if failed

    for (const otpEntry of validOtps) {
        otpToUpdate = otpEntry.id; // Just take the last one or logic specific? Usually we track per PHONE or per OTP.
        // If we track per phone, we should update ALL or a specific record?
        // User said: "increment a per-phone failed counter ... on otps".
        // Let's use the valid entries.

        const isMatch = await bcrypt.compare(code, otpEntry.codeHash);
        if (isMatch) {
            matchedOtpId = otpEntry.id;
            break;
        }
    }

    if (!matchedOtpId) {
        // Increment attempts on the valid OTPs (or the most recent one)
        // Since we are iterating, if we fail, we should increment counter.
        // Simpler: Increment counter on ALL valid OTPs for this phone? 
        // Or better: Just increment on the most recent one.
        // Let's increment on all for safety or just find one to hang the penalty on.
        if (validOtps.length > 0) {
            // Update attempts
            const targetOtp = validOtps[0]; // Penalty applies to the phone session

            // Check if threshold reached
            if ((targetOtp.failedAttempts || 0) + 1 >= MAX_ATTEMPTS) {
                // Block
                await db.update(otps)
                    .set({
                        blockedUntil: new Date(Date.now() + LOCKOUT_MS),
                        failedAttempts: (targetOtp.failedAttempts || 0) + 1
                    })
                    .where(eq(otps.phoneNumber, phoneNumber)); // Block ALL for this phone
            } else {
                // Increment
                await db.update(otps)
                    .set({ failedAttempts: (targetOtp.failedAttempts || 0) + 1 })
                    .where(eq(otps.phoneNumber, phoneNumber));
            }
        }
        throw new Error("Invalid or expired OTP");
    }

    // 3. Atomic consume: Delete the used OTP (and others?)
    const deletedOtp = await db.delete(otps)
        .where(eq(otps.id, matchedOtpId))
        .returning();

    if (deletedOtp.length === 0) {
        throw new Error("Invalid or expired OTP");
    }

    // Clear other OTPs for this phone to reset state?
    // User requested "reset/clear the failed counter and any lock".
    // Deleting the OTP effectively clears its counter.
    // We should ensure no leftover 'blocked' records exist if they were separate. 
    // Since we block on 'otps', deleting them clears the block?
    // If we blocked ALL, we might have rows with 'blocked_until' that are NOT matched.
    // So explicit clear might be good:
    await db.delete(otps).where(eq(otps.phoneNumber, phoneNumber));

    // 4. Check/Create User
    let user = await db.query.users.findFirst({
        where: eq(users.phoneNumber, phoneNumber),
    });

    let isNewUser = false;

    if (!user) {
        const result = await db.insert(users).values({
            phoneNumber,
        }).returning();
        user = result[0];
        isNewUser = true;
    }

    return { user, isNewUser };
}
