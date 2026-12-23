import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/responseSend";
import * as authService from "./auth.service";

export const signup = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const user = await authService.signup(req.body);
        sendSuccess(res, 201, "User registered successfully", user);
    } catch (error) {
        next(error);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const data = await authService.login(req.body);
        sendSuccess(res, 200, "Login successful", data);
    } catch (error) {
        next(error);
    }
};
