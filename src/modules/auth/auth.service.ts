import { eq, and, gt } from "drizzle-orm";
import { getSMSProvider } from "../../providers/sms.provider";
import { db } from "../../config/db";
import { otps, users } from "../../db/schema";
import { randomInt } from "crypto";
import bcrypt from "bcrypt";

export async function generateAndSendOTP(phoneNumber: string): Promise<string> {
    // 1. Generate 6-digit code (inclusive)
    const code = randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // 2. Hash the OTP
    const saltRounds = 10;
    const codeHash = await bcrypt.hash(code, saltRounds);

    // 3. Delete existing OTPs for this number to prevent clutter
    await db.delete(otps).where(eq(otps.phoneNumber, phoneNumber));

    // 4. Store new OTP Hash
    await db.insert(otps).values({
        phoneNumber,
        codeHash,
        expiresAt,
    });

    // 5. Send OTP via configured provider
    const smsProvider = getSMSProvider();
    await smsProvider.sendOTP(phoneNumber, code);

    // Return code for debug purposes (controller decides whether to expose it)
    return code;
}

export async function verifyOTPAndLogin(phoneNumber: string, code: string) {
    // 1. Find all valid OTP entries for this number (could be multiple if race condition, but we clean up)
    // We only want ones that haven't expired.
    const validOtps = await db.select().from(otps).where(
        and(
            eq(otps.phoneNumber, phoneNumber),
            gt(otps.expiresAt, new Date())
        )
    );

    let matchedOtpId: number | null = null;

    // 2. Verify against hashes
    for (const otpEntry of validOtps) {
        const isMatch = await bcrypt.compare(code, otpEntry.codeHash);
        if (isMatch) {
            matchedOtpId = otpEntry.id;
            break;
        }
    }

    if (!matchedOtpId) {
        throw new Error("Invalid or expired OTP");
    }

    // 3. Atomic consume: Delete the used OTP
    // We rely on the fact that if we successfully deleted it, we 'consumed' it.
    const deletedOtp = await db.delete(otps)
        .where(eq(otps.id, matchedOtpId))
        .returning();

    if (deletedOtp.length === 0) {
        // Race condition: Someone else consumed it just now
        throw new Error("Invalid or expired OTP"); // Treat as invalid
    }

    // 4. Check if user exists
    let user = await db.query.users.findFirst({
        where: eq(users.phoneNumber, phoneNumber),
    });

    let isNewUser = false;

    // 5. Create user if not exists (Registration)
    if (!user) {
        const result = await db.insert(users).values({
            phoneNumber,
        }).returning();
        user = result[0];
        isNewUser = true;
    }

    return { user, isNewUser };
}
