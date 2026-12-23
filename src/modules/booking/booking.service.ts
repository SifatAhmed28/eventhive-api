import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { parseId, parsePositiveInt } from "../../utils/helpers";

const bookingColumns = `id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`;

export const createBooking = async (body: any, userId: number) => {
    const errors: { field: string; message: string }[] = [];

    const eventId = parsePositiveInt(body?.event_id);
    if (eventId === null) {
        errors.push({
            field: "event_id",
            message: "event_id must be a positive integer",
        });
    }

    const ticketsBooked = parsePositiveInt(body?.tickets_booked);
    if (ticketsBooked === null) {
        errors.push({
            field: "tickets_booked",
            message: "tickets_booked must be an integer greater than 0",
        });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const eventIdValue = eventId as number;
    const ticketsValue = ticketsBooked as number;

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const eventResult = await client.query(
            "SELECT * FROM events WHERE id = $1 FOR UPDATE",
            [eventIdValue],
        );

        const event = eventResult.rows[0];

        if (!event) {
            throw new AppError(404, "Event not found");
        }

        if (event.organizer_id === userId) {
            throw new AppError(403, "Organizers cannot book their own events");
        }

        if (new Date(event.date).getTime() < Date.now()) {
            throw new AppError(
                400,
                "Cannot book tickets for an event that has already passed",
            );
        }

        if (event.available_seats < ticketsValue) {
            throw new AppError(
                400,
                "Insufficient available seats for this event",
            );
        }

        const totalPrice =
            Math.round(Number(event.price) * ticketsValue * 100) / 100;

        await client.query(
            `UPDATE events
             SET available_seats = available_seats - $1, updated_at = NOW()
             WHERE id = $2`,
            [ticketsValue, eventIdValue],
        );

        const bookingResult = await client.query(
            `INSERT INTO bookings
                (event_id, attendee_id, tickets_booked, total_price, status)
             VALUES ($1, $2, $3, $4, 'confirmed')
             RETURNING ${bookingColumns}`,
            [eventIdValue, userId, ticketsValue, totalPrice.toFixed(2)],
        );

        await client.query("COMMIT");

        return bookingResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const getUserBookings = async (userId: number) => {
    const result = await pool.query(
        `SELECT b.id,
                b.tickets_booked,
                b.total_price,
                b.status,
                b.created_at,
                e.id AS event_id,
                e.title AS event_title,
                e.date AS event_date,
                e.location AS event_location
         FROM bookings b
         JOIN events e ON e.id = b.event_id
         WHERE b.attendee_id = $1
         ORDER BY b.created_at DESC, b.id DESC`,
        [userId],
    );

    const bookings = result.rows.map((row) => {
        return {
            id: row.id,
            event: {
                id: row.event_id,
                title: row.event_title,
                date: row.event_date,
                location: row.event_location,
            },
            tickets_booked: row.tickets_booked,
            total_price: row.total_price,
            status: row.status,
            created_at: row.created_at,
        };
    });

    return bookings;
};

export const cancelBooking = async (idParam: string, userId: number) => {
    const id = parseId(idParam);

    if (id === null) {
        throw new AppError(400, "Invalid booking id");
    }

    const bookingResult = await pool.query(
        "SELECT * FROM bookings WHERE id = $1",
        [id],
    );

    const booking = bookingResult.rows[0];

    if (!booking) {
        throw new AppError(404, "Booking not found");
    }

    if (booking.attendee_id !== userId) {
        throw new AppError(403, "Forbidden: you do not own this booking");
    }

    if (booking.status === "cancelled") {
        throw new AppError(409, "Booking is already cancelled");
    }

    const eventResult = await pool.query(
        "SELECT * FROM events WHERE id = $1",
        [booking.event_id],
    );

    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    if (new Date(event.date).getTime() < Date.now()) {
        throw new AppError(
            400,
            "Cannot cancel a booking for an event that has already passed",
        );
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const updatedResult = await client.query(
            `UPDATE bookings
             SET status = 'cancelled', updated_at = NOW()
             WHERE id = $1
             RETURNING ${bookingColumns}`,
            [id],
        );

        await client.query(
            `UPDATE events
             SET available_seats = LEAST(total_seats, available_seats + $1),
                 updated_at = NOW()
             WHERE id = $2`,
            [booking.tickets_booked, booking.event_id],
        );

        await client.query("COMMIT");

        return updatedResult.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};
