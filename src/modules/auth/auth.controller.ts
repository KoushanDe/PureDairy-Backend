import { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { generateAndSendOTP, verifyOTPAndLogin } from "./auth.service";

export const sendOtpSchema = z.object({
    phoneNumber: z.string().min(10, "Invalid phone number"),
});

export const verifyOtpSchema = z.object({
    phoneNumber: z.string().min(10),
    code: z.string().length(6),
});

export async function sendOtpHandler(
    request: FastifyRequest<{ Body: { phoneNumber: string } }>,
    reply: FastifyReply
) {
    const { phoneNumber } = request.body;
    try {
        const code = await generateAndSendOTP(phoneNumber);

        const response: any = { message: "OTP sent successfully" };

        // Return debug_code only if explicit flag is enabled AND we are not in production
        console.log('DEBUG CHECK:', process.env.ENABLE_DEBUG_OTP, process.env.NODE_ENV);
        if (process.env.ENABLE_DEBUG_OTP === 'true' && process.env.NODE_ENV !== 'production') {
            response.debug_code = code;
        }

        return reply.send(response);
    } catch (error) {
        request.log.error(error); // Log full error on server
        return reply.code(500).send({ message: "Failed to send OTP" });
    }
}

export async function verifyOtpHandler(
    request: FastifyRequest<{ Body: { phoneNumber: string; code: string } }>,
    reply: FastifyReply
) {
    const { phoneNumber, code } = request.body;

    try {
        const { user, isNewUser } = await verifyOTPAndLogin(phoneNumber, code);

        const token = request.server.jwt.sign({
            id: user.id,
            role: user.role,
        });

        // Safe User DTO
        const safeUser = {
            id: user.id,
            email: user.email,
            phoneNumber: user.phoneNumber,
            name: user.name,
            role: user.role,
            age: user.age
            // Exclude created_at, updated_at or other internal fields if necessary
        };

        return reply.send({
            message: "Login successful",
            token,
            user: safeUser,
            isNewUser,
        });
    } catch (error: any) {
        request.log.error(error); // Log error
        // Return generic error message
        return reply.code(401).send({ message: "Authentication failed" });
    }
}
