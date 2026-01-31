import { pgTable, serial, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    email: text("email").unique(), // Now optional
    phoneNumber: text("phone_number").unique().notNull(), // New primary login method
    name: text("name"),
    age: integer("age"),
    role: text("role").default("customer"),
    createdAt: timestamp("created_at").defaultNow(),
});

export const otps = pgTable("otps", {
    id: serial("id").primaryKey(),
    phoneNumber: text("phone_number").notNull(),
    codeHash: text("code_hash").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
    failedAttempts: integer("failed_attempts").default(0),
    blockedUntil: timestamp("blocked_until"),
});