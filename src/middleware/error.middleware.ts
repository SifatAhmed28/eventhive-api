import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";
import { sendError } from "../utils/responseSend";

const errorHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (res.headersSent) {
        return;
    }

    if (err instanceof AppError) {
        sendError(res, err.statusCode, err.message, err.errors);
        return;
    }

    // Duplicate email from PostgreSQL unique constraint.
    if (err && err.code === "23505") {
        sendError(res, 409, "Email already registered");
        return;
    }

    // Other database input errors.
    if (
        err &&
        (err.code === "23514" ||
            err.code === "23503" ||
            err.code === "22P02" ||
            err.code === "22003")
    ) {
        sendError(res, 400, "Invalid input");
        return;
    }

    // Invalid JSON sent in the request body.
    if (err instanceof SyntaxError) {
        sendError(res, 400, "Invalid JSON payload");
        return;
    }

    console.error(err);
    sendError(res, 500, "Internal Server Error");
};

export default errorHandler;
