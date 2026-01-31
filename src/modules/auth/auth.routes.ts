import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import {
    sendOtpHandler,
    verifyOtpHandler,
    sendOtpSchema,
    verifyOtpSchema
} from "./auth.controller";

export async function authRoutes(app: FastifyInstance) {
    app.withTypeProvider<ZodTypeProvider>()
        .post("/send-otp", {
            schema: { body: sendOtpSchema },
            config: {
                rateLimit: {
                    max: 30,
                    timeWindow: '1 minute'
                }
            }
        }, sendOtpHandler)
        .post("/verify-otp", {
            schema: { body: verifyOtpSchema },
            config: {
                rateLimit: {
                    max: 30,
                    timeWindow: '1 minute'
                }
            }
        }, verifyOtpHandler);
}
