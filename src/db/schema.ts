import { pgTable, serial, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
    id: serial("id").primaryKey(),
    email: text("email").unique().notNull(),
    password: text("password").notNull(), // Hashed
    role: text("role").default("customer"),
    createdAt: timestamp("created_at").defaultNow(),
});