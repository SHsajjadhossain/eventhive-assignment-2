import app from "./app.js";
import { env } from "./config/env.js";
import { pool } from "./config/db.js";

async function startServer() {
  try {
    await pool.query("SELECT 1");

    app.listen(env.PORT, "0.0.0.0", () => {
      console.log(`EventHive API is running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Could not connect to PostgreSQL:", error);
    process.exit(1);
  }
}

void startServer();
