import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { registerHandler, registerSchema } from "./user.controller";

export async function userRoutes(app: FastifyInstance) {
  // Use Zod provider for type safety
  app.withTypeProvider<ZodTypeProvider>().post(
    "/register",
    {
      schema: {
        body: registerSchema, // Auto-validates request!
      },
    },
    registerHandler
  );
}