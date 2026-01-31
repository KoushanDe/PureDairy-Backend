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
    request: FastifyRequest<{ Body: z.infer<typeof sendOtpSchema> }>,
    reply: FastifyReply
) {
    const { phoneNumber } = request.body;
    const code = await generateAndSendOTP(phoneNumber);

    return reply.send({
        message: "OTP sent successfully",
        debug_code: code // Remove in production!
    });
}

export async function verifyOtpHandler(
    request: FastifyRequest<{ Body: z.infer<typeof verifyOtpSchema> }>,
    reply: FastifyReply
) {
    const { phoneNumber, code } = request.body;

    try {
        const result = await verifyOTPAndLogin(phoneNumber, code);

        // Generate JWT
        const token = request.server.jwt.sign({
            id: result.user.id,
            role: result.user.role
        });

        return reply.send({
            message: "Login successful",
            token,
            user: result.user,
            isNewUser: result.isNewUser
        });
    } catch (error: any) {
        return reply.code(401).send({ message: error.message });
    }
}
