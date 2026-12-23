import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import errorHandler from "./middleware/error.middleware";
import { AppError } from "./utils/AppError";
import authRoutes from "./modules/auth/auth.route";
import eventRoutes from "./modules/event/event.route";
import bookingRoutes from "./modules/booking/booking.route";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "Server is healthy",
    });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use((req: Request, res: Response, next: NextFunction) => {
    next(new AppError(404, "Route not found"));
});


app.use(errorHandler);

export default app;
