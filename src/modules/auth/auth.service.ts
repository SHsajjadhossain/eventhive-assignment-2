import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import type { SignupInput } from "../../utils/validation.js";
import type { UserRecord } from "./auth.types.js";

export async function registerUser(input: SignupInput): Promise<UserRecord> {
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE email = $1",
    [input.email]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(input.password, 10);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, hashedPassword, input.role]
    );

    return result.rows[0] as UserRecord;
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AppError(409, "Email already registered");
    }

    throw error;
  }
}

export async function loginUser(email: string, password: string) {
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [email]
  );

  const user = result.rows[0] as
    | { id: number; name: string; email: string; password: string; role: "attendee" | "organizer" }
    | undefined;

  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const passwordMatched = await bcrypt.compare(password, user.password);

  if (!passwordMatched) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] }
  );

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
}
