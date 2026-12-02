import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const authorization = req.get("authorization");

  if (!authorization) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  let token = authorization.trim();

  if (token.toLowerCase().startsWith("bearer ")) {
    token = token.slice(7).trim();
  }

  if (!token) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      !Number.isInteger(Number(decoded.id)) ||
      Number(decoded.id) <= 0 ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      next(new AppError(401, "Unauthorized"));
      return;
    }

    req.user = {
      id: Number(decoded.id),
      role: decoded.role
    };

    next();
  } catch {
    next(new AppError(401, "Unauthorized"));
  }
}

export function requireOrganizer(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== "organizer") {
    next(new AppError(403, "Forbidden"));
    return;
  }

  next();
}
