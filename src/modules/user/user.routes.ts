import { FastifyInstance } from "fastify";
import { ZodTypeProvider } from "fastify-type-provider-zod";
import { registerHandler, registerSchema, updateProfileHandler, updateProfileSchema, checkUserExistenceHandler, checkUserExistenceSchema } from "./user.controller";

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

  app.withTypeProvider<ZodTypeProvider>().put(
    "/profile",
    {
      onRequest: [app.authenticate], // Protect this route
      schema: {
        body: updateProfileSchema,
      },
    },
    updateProfileHandler
  );

  app.withTypeProvider<ZodTypeProvider>().get(
    "/exist",
    {
      schema: {
        querystring: checkUserExistenceSchema,
      },
      config: {
        rateLimit: {
          max: 20,
          timeWindow: '1 minute'
        }
      }
    },
    checkUserExistenceHandler
  );
}