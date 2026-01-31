import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import {
    sendOtpHandler,
    verifyOtpHandler,
    sendOtpSchema,
    verifyOtpSchema
} from "./auth.controller";

export async function authRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>().post(
        "/send-otp",
        {
            schema: {
                body: sendOtpSchema,
            },
        },
        sendOtpHandler
    );

    app.withTypeProvider<ZodTypeProvider>().post(
        "/verify-otp",
        {
            schema: {
                body: verifyOtpSchema,
            },
        },
        verifyOtpHandler
    );
}
