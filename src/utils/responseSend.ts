import type { Response } from "express";

export const sendSuccess = (
    res: Response,
    statusCode: number,
    message: string,
    data: unknown,
) => {
    res.status(statusCode).json({
        success: true,
        message: message,
        data: data,
    });
};

export const sendError = (
    res: Response,
    statusCode: number,
    message: string,
    errors?: { field?: string; message: string }[],
) => {
    const body: {
        success: boolean;
        message: string;
        errors?: { field?: string; message: string }[];
    } = {
        success: false,
        message: message,
    };

    if (errors) {
        body.errors = errors;
    }

    res.status(statusCode).json(body);
};
