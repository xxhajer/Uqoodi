import app from "./app";
import { logger } from "./lib/logger";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seedAdminUser() {
  try {
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, "nasser"));
    if (!existing) {
      await db.insert(usersTable).values({
        username: "nasser",
        password: "1234",
        role: "admin",
      });
      logger.info("Admin user 'nasser' created");
    }

    const [existingManager] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.username, "hajer"));
    if (!existingManager) {
      await db.insert(usersTable).values({
        username: "hajer",
        password: "123456",
        role: "manager",
      });
      logger.info("Manager user 'hajer' created");
    }
  } catch (err) {
    logger.warn({ err }, "Could not seed admin user");
  }
}

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

seedAdminUser().then(() => {
  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });
});
