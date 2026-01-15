import Fastify from "fastify";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { userRoutes } from "./modules/user/user.routes";
import dotenv from 'dotenv';

dotenv.config();

const app = Fastify({ logger: true });

// Setup Zod Validation for Fastify
app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

// Register Routes
app.register(userRoutes, { prefix: "api/users" });

// Health Check
app.get("/", async () => {
  return { status: "Lumiagen Labs Backend is Online" };
});

const start = async () => {
  try {
    await app.listen({ port: parseInt(process.env.PORT || "3000") });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();