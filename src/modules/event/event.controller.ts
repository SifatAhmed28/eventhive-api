import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/responseSend";
import * as eventService from "./event.service";

export const createEvent = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const event = await eventService.createEvent(req.body, req.user!.id);
        sendSuccess(res, 201, "Event created successfully", event);
    } catch (error) {
        next(error);
    }
};

export const getAllEvents = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const events = await eventService.getAllEvents(req.query.search);
        sendSuccess(res, 200, "Events retrieved successfully", events);
    } catch (error) {
        next(error);
    }
};

export const getEventById = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const event = await eventService.getEventById(
            String(req.params.id),
        );
        sendSuccess(res, 200, "Event retrieved successfully", event);
    } catch (error) {
        next(error);
    }
};

export const updateEvent = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const event = await eventService.updateEvent(
            String(req.params.id),
            req.body,
            req.user!.id,
        );
        sendSuccess(res, 200, "Event updated successfully", event);
    } catch (error) {
        next(error);
    }
};

export const deleteEvent = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        await eventService.deleteEvent(String(req.params.id), req.user!.id);
        sendSuccess(res, 200, "Event deleted successfully", null);
    } catch (error) {
        next(error);
    }
};
