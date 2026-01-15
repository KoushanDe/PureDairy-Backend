import { FastifyReply, FastifyRequest } from "fastify";
import { createUser } from "./user.service";
import { z } from "zod";

// Define the input schema (Zod is amazing here)
export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function registerHandler(
  request: FastifyRequest<{ Body: z.infer<typeof registerSchema> }>,
  reply: FastifyReply
) {
  const { email, password } = request.body;

  // In real app: Hash password here
  const user = await createUser(email, password);

  return reply.code(201).send({
    id: user.id,
    email: user.email,
    message: "Welcome to Lumiagen Labs"
  });
}