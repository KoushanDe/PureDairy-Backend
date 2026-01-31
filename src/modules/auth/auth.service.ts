import { eq, and, gt } from "drizzle-orm";
import { getSMSProvider } from "../../providers/sms.provider";
import { db } from "../../config/db";
import { otps, users } from "../../db/schema";
import { randomInt } from "crypto";

export async function generateAndSendOTP(phoneNumber: string) {
    // 1. Generate 6-digit code
    const code = randomInt(100000, 999999).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // 2. Delete existing OTPs for this number to prevent clutter
    await db.delete(otps).where(eq(otps.phoneNumber, phoneNumber));

    // 3. Store new OTP
    await db.insert(otps).values({
        phoneNumber,
        code,
        expiresAt,
    });

    // 4. Send OTP via configured provider
    const smsProvider = getSMSProvider();
    await smsProvider.sendOTP(phoneNumber, code);

    // For debugging/testing, return code (remove in strict prod if needed)
    return code;
}

export async function verifyOTPAndLogin(phoneNumber: string, code: string) {
    // 1. Find valid OTP
    const validOtp = await db.query.otps.findFirst({
        where: and(
            eq(otps.phoneNumber, phoneNumber),
            eq(otps.code, code),
            gt(otps.expiresAt, new Date())
        ),
    });

    if (!validOtp) {
        throw new Error("Invalid or expired OTP");
    }

    // 2. Clear used OTP
    await db.delete(otps).where(eq(otps.id, validOtp.id));

    // 3. Check if user exists
    let user = await db.query.users.findFirst({
        where: eq(users.phoneNumber, phoneNumber),
    });

    let isNewUser = false;

    // 4. Create user if not exists (Registration)
    if (!user) {
        const result = await db.insert(users).values({
            phoneNumber,
        }).returning();
        user = result[0];
        isNewUser = true;
    }

    return { user, isNewUser };
}
