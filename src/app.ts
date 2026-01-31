import Fastify, { FastifyReply, FastifyRequest } from "fastify";
import { serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";
import { userRoutes } from "./modules/user/user.routes";
import { authRoutes } from "./modules/auth/auth.routes";
import fastifyJwt from "@fastify/jwt";
import dotenv from 'dotenv';

dotenv.config();

const app = Fastify({ logger: true });

// Setup Zod Validation for Fastify
app.setValidatorCompiler(validatorCompiler);
import rateLimit from '@fastify/rate-limit';

// ... imports

app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute'
});

app.setSerializerCompiler(serializerCompiler);

// Register JWT
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  console.error("FATAL: JWT_SECRET is not defined in environment.");
  process.exit(1);
}

app.register(fastifyJwt, {
  secret: jwtSecret,
});

app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
  try {
    await request.jwtVerify();
  } catch (err) {
    reply.send(err);
    return; // Ensure flow stops here
  }
});

// Register Routes
app.register(authRoutes, { prefix: "api/auth" });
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