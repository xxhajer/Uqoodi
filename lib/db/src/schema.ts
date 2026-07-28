import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email"),
  department: text("department"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const contractsTable = pgTable("contracts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id"),
  fileName: text("file_name"),
  contractTitle: text("contract_title"),
  score: integer("score"),
  scoreLabel: text("score_label"),
  scoreColor: text("score_color"),
  analysisOptions: jsonb("analysis_options"),
  issues: jsonb("issues"),
  highCount: integer("high_count"),
  mediumCount: integer("medium_count"),
  lowCount: integer("low_count"),
  expirationDate: text("expiration_date"),
  analyzedAt: timestamp("analyzed_at").notNull().defaultNow(),
});
