import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/responseSend";
import * as bookingService from "./booking.service";

export const createBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const booking = await bookingService.createBooking(
            req.body,
            req.user!.id,
        );
        sendSuccess(res, 201, "Tickets booked successfully", booking);
    } catch (error) {
        next(error);
    }
};

export const getUserBookings = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const bookings = await bookingService.getUserBookings(req.user!.id);
        sendSuccess(res, 200, "Bookings retrieved successfully", bookings);
    } catch (error) {
        next(error);
    }
};

export const cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const booking = await bookingService.cancelBooking(
            String(req.params.id),
            req.user!.id,
        );
        sendSuccess(res, 200, "Booking cancelled successfully", booking);
    } catch (error) {
        next(error);
    }
};
