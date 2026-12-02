import type { Request, Response } from "express";
import { loginUser, registerUser } from "./auth.service.js";
import { validateLogin, validateSignup } from "../../utils/validation.js";

export async function signup(req: Request, res: Response) {
  const input = validateSignup(req.body);
  const user = await registerUser(input);

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user
  });
}

export async function login(req: Request, res: Response) {
  const input = validateLogin(req.body);
  const data = await loginUser(input.email, input.password);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data
  });
}
