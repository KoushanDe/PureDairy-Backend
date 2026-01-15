import { eq } from "drizzle-orm";
import { db } from "../../config/db";
import { users } from "../../db/schema";

export async function createUser(email: string, passwordHash: string) {
    const result = await db.insert(users).values({
        email,
        password: passwordHash,
        role: "admin", // Default for now
    }).returning();

    return result[0];
}

export async function findUserByEmail(email: string) {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
}