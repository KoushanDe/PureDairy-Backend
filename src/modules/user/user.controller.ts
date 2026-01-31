import { FastifyReply, FastifyRequest } from "fastify";
import { createUser } from "./user.service";
import { z } from "zod";
import { ZodTypeProvider } from "fastify-type-provider-zod";

// Define the input schema (Zod is amazing here)
export const registerSchema = z.object({
  email: z.string().email(),
  phoneNumber: z.string().min(10),
});

export async function registerHandler(
  request: FastifyRequest<{}, any, any, { body: typeof registerSchema }, ZodTypeProvider>,
  reply: FastifyReply
) {
  const { email, phoneNumber } = request.body;

  // In real app: Hash password here
  const user = await createUser(email, phoneNumber);

  return reply.code(201).send({
    id: user.id,
    email: user.email,
    message: "Welcome to Lumiagen Labs"
  });
}

export const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  age: z.number().min(1).optional(),
  email: z.string().email().optional(),
});

export async function updateProfileHandler(
  request: FastifyRequest<{}, any, any, { body: typeof updateProfileSchema }, ZodTypeProvider>,
  reply: FastifyReply
) {
  // Extract user ID from JWT token (assume it's attached via authentication)
  const user = request.user as { id: number };

  if (!user || !user.id) {
    return reply.code(401).send({ message: "Unauthorized" });
  }

  const updatedUser = await updateUser(user.id, request.body);

  return reply.send({
    message: "Profile updated successfully",
    user: updatedUser
  });
}

import { updateUser, findUserByPhoneNumber } from "./user.service";

export const checkUserExistenceSchema = z.object({
  phoneNumber: z.string().min(10),
});

export async function checkUserExistenceHandler(
  request: FastifyRequest<{}, any, any, { querystring: typeof checkUserExistenceSchema }, ZodTypeProvider>,
  reply: FastifyReply
) {
  const { phoneNumber } = request.query;
  const user = await findUserByPhoneNumber(phoneNumber);

  return reply.send({
    exists: !!user,
    user: user ? {
      id: user.id,
      name: user.name,
      email: user.email
    } : null
  });
}