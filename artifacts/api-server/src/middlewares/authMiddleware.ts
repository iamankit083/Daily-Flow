import { Request, Response, NextFunction } from "express";
import { getUserFromToken } from "../lib/auth";
import type { User } from "@workspace/db";

declare global {
  namespace Express {
    interface Request {
      user?: User;
      isAuthenticated(): this is AuthenticatedRequest;
    }
    interface AuthenticatedRequest extends Request {
      user: User;
    }
  }
}

export async function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const authHeader = req.headers["authorization"];
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    try {
      const user = await getUserFromToken(token);
      if (user) {
        req.user = user;
      }
    } catch {
      // ignore
    }
  }
  req.isAuthenticated = function (): this is Express.AuthenticatedRequest {
    return !!this.user;
  };
  next();
}
