import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required but was not provided.");
}

const client = postgres(connectionString, { ssl: "require" });

export const db = drizzle(client, { schema });

// ---------------------------------------------------------------------------
// Lightweight, idempotent schema bootstrap.
//
// This repository does not use drizzle-kit migrations (no migration files
// are checked in), so we ensure the tables required by the API routes exist
// on every boot. CREATE TABLE IF NOT EXISTS is safe to run repeatedly and
// keeps deploys self-contained without a separate migration step.
// ---------------------------------------------------------------------------

await client`
  CREATE TABLE IF NOT EXISTS users (
    id serial PRIMARY KEY,
    username text NOT NULL UNIQUE,
    password text NOT NULL,
    email text,
    department text,
    role text NOT NULL DEFAULT 'user',
    created_at timestamp NOT NULL DEFAULT now()
  )
`;

await client`
  CREATE TABLE IF NOT EXISTS contracts (
    id serial PRIMARY KEY,
    user_id integer,
    file_name text,
    contract_title text,
    score integer,
    score_label text,
    score_color text,
    analysis_options jsonb,
    issues jsonb,
    high_count integer,
    medium_count integer,
    low_count integer,
    expiration_date text,
    analyzed_at timestamp NOT NULL DEFAULT now()
  )
`;

export * from "./schema";
