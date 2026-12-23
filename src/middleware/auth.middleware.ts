import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../config/env";
import { AppError } from "../utils/AppError";

export const auth = (req: Request, res: Response, next: NextFunction) => {
    try {
        const header = req.headers.authorization;

        if (!header || header.trim() === "") {
            throw new AppError(401, "Authentication token is required");
        }

        let token = header.trim();
        if (token.toLowerCase().startsWith("bearer ")) {
            token = token.slice(7).trim();
        }

        if (token === "") {
            throw new AppError(401, "Authentication token is required");
        }

        const decoded = jwt.verify(token, config.jwtSecret);

        if (
            typeof decoded !== "object" ||
            decoded === null ||
            typeof decoded.id !== "number" ||
            (decoded.role !== "attendee" && decoded.role !== "organizer")
        ) {
            throw new AppError(401, "Invalid or expired token");
        }

        req.user = {
            id: decoded.id,
            role: decoded.role,
        };

        next();
    } catch (error) {
        if (error instanceof AppError) {
            next(error);
        } else {
            next(new AppError(401, "Invalid or expired token"));
        }
    }
};

export const allowRoles = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            next(new AppError(401, "Authentication token is required"));
            return;
        }

        if (!roles.includes(req.user.role)) {
            next(
                new AppError(
                    403,
                    "Forbidden: you do not have permission to perform this action",
                ),
            );
            return;
        }

        next();
    };
};
