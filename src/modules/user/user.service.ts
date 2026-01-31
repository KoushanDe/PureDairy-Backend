import { eq } from "drizzle-orm";
import { db } from "../../config/db";
import { users } from "../../db/schema";

export async function createUser(email: string | null, phoneNumber: string) {
    const result = await db.insert(users).values({
        email,
        phoneNumber,
        role: "customer", // Default role (was admin)
    }).returning();

    return result[0];
}

export async function findUserByEmail(email: string) {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
}

export async function updateUser(id: number, data: { name?: string; age?: number; email?: string }) {
    if (Object.keys(data).length === 0) {
        throw new Error("No fields to update");
    }

    const result = await db.update(users)
        .set(data)
        .where(eq(users.id, id))
        .returning();

    if (result.length === 0) {
        return null; // Or throw NotFoundError
    }
    return result[0];
}

export async function findUserByPhoneNumber(phoneNumber: string) {
    const result = await db.select().from(users).where(eq(users.phoneNumber, phoneNumber));
    return result[0];
}