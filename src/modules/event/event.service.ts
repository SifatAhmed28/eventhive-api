import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import {
    isNonEmptyString,
    parseDate,
    parseId,
    parseNumber,
    parsePositiveInt,
} from "../../utils/helpers";

const eventColumns = `id, title, description, category, date, location,
    total_seats, available_seats, price, organizer_id, created_at, updated_at`;

export const createEvent = async (body: any, organizerId: number) => {
    const errors: { field: string; message: string }[] = [];

    if (!isNonEmptyString(body?.title)) {
        errors.push({ field: "title", message: "Title is required" });
    }

    if (!isNonEmptyString(body?.description)) {
        errors.push({
            field: "description",
            message: "Description is required",
        });
    }

    if (!isNonEmptyString(body?.category)) {
        errors.push({ field: "category", message: "Category is required" });
    }

    const date = parseDate(body?.date);
    if (!date) {
        errors.push({ field: "date", message: "A valid date is required" });
    }

    if (!isNonEmptyString(body?.location)) {
        errors.push({ field: "location", message: "Location is required" });
    }

    const totalSeats = parsePositiveInt(body?.total_seats);
    if (totalSeats === null) {
        errors.push({
            field: "total_seats",
            message: "Total seats must be an integer greater than 0",
        });
    }

    const price = parseNumber(body?.price);
    if (price === null || price < 0) {
        errors.push({
            field: "price",
            message: "Price must be a number greater than or equal to 0",
        });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const result = await pool.query(
        `INSERT INTO events
            (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
         RETURNING ${eventColumns}`,
        [
            body.title.trim(),
            body.description.trim(),
            body.category.trim(),
            date,
            body.location.trim(),
            totalSeats,
            price,
            organizerId,
        ],
    );

    return result.rows[0];
};

export const getAllEvents = async (search: unknown) => {
    let searchText = "";

    if (typeof search === "string") {
        searchText = search.trim();
    }

    if (searchText !== "") {
        const result = await pool.query(
            `SELECT ${eventColumns}
             FROM events
             WHERE title ILIKE $1 OR description ILIKE $1
             ORDER BY created_at DESC, id DESC`,
            [`%${searchText}%`],
        );
        return result.rows;
    }

    const result = await pool.query(
        `SELECT ${eventColumns}
         FROM events
         ORDER BY created_at DESC, id DESC`,
    );

    return result.rows;
};

export const getEventById = async (idParam: string) => {
    const id = parseId(idParam);

    if (id === null) {
        throw new AppError(400, "Invalid event id");
    }

    const eventResult = await pool.query(
        `SELECT ${eventColumns} FROM events WHERE id = $1`,
        [id],
    );

    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    const organizerResult = await pool.query(
        "SELECT id, name, email FROM users WHERE id = $1",
        [event.organizer_id],
    );

    const organizer = organizerResult.rows[0];

    if (!organizer) {
        throw new AppError(404, "Organizer not found");
    }

    return {
        ...event,
        organizer: organizer,
    };
};

export const updateEvent = async (
    idParam: string,
    body: any,
    userId: number,
) => {
    const id = parseId(idParam);

    if (id === null) {
        throw new AppError(400, "Invalid event id");
    }

    const eventResult = await pool.query(
        `SELECT ${eventColumns} FROM events WHERE id = $1`,
        [id],
    );

    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
        throw new AppError(403, "Forbidden: you are not the owner of this event");
    }

    const allowedFields = [
        "title",
        "description",
        "category",
        "date",
        "location",
        "total_seats",
        "price",
    ];

    let providedFields = 0;
    for (const field of allowedFields) {
        if (body && body[field] !== undefined) {
            providedFields = providedFields + 1;
        }
    }

    if (providedFields === 0) {
        throw new AppError(400, "Validation Error", [
            {
                field: "body",
                message: "At least one field is required to update",
            },
        ]);
    }

    const errors: { field: string; message: string }[] = [];

    // Start with the current values and replace only the provided ones.
    let title = event.title;
    let description = event.description;
    let category = event.category;
    let date = event.date;
    let location = event.location;
    let totalSeats = event.total_seats;
    let availableSeats = event.available_seats;
    let price = event.price;

    if (body.title !== undefined) {
        if (!isNonEmptyString(body.title)) {
            errors.push({
                field: "title",
                message: "Title must be a non-empty string",
            });
        } else {
            title = body.title.trim();
        }
    }

    if (body.description !== undefined) {
        if (!isNonEmptyString(body.description)) {
            errors.push({
                field: "description",
                message: "Description must be a non-empty string",
            });
        } else {
            description = body.description.trim();
        }
    }

    if (body.category !== undefined) {
        if (!isNonEmptyString(body.category)) {
            errors.push({
                field: "category",
                message: "Category must be a non-empty string",
            });
        } else {
            category = body.category.trim();
        }
    }

    if (body.date !== undefined) {
        const parsedDate = parseDate(body.date);
        if (!parsedDate) {
            errors.push({
                field: "date",
                message: "A valid date is required",
            });
        } else {
            date = parsedDate;
        }
    }

    if (body.location !== undefined) {
        if (!isNonEmptyString(body.location)) {
            errors.push({
                field: "location",
                message: "Location must be a non-empty string",
            });
        } else {
            location = body.location.trim();
        }
    }

    if (body.total_seats !== undefined) {
        const parsedTotalSeats = parsePositiveInt(body.total_seats);
        if (parsedTotalSeats === null) {
            errors.push({
                field: "total_seats",
                message: "Total seats must be an integer greater than 0",
            });
        } else {
            totalSeats = parsedTotalSeats;
        }
    }

    if (body.price !== undefined) {
        const parsedPrice = parseNumber(body.price);
        if (parsedPrice === null || parsedPrice < 0) {
            errors.push({
                field: "price",
                message: "Price must be a number greater than or equal to 0",
            });
        } else {
            price = parsedPrice;
        }
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    // If total_seats is changed, recalculate available seats.
    if (body.total_seats !== undefined) {
        const soldResult = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
             FROM bookings
             WHERE event_id = $1 AND status = 'confirmed'`,
            [id],
        );

        const sold = soldResult.rows[0].sold;

        if (totalSeats < sold) {
            throw new AppError(
                400,
                "total_seats cannot be less than the number of tickets already sold",
            );
        }

        availableSeats = totalSeats - sold;
    }

    const result = await pool.query(
        `UPDATE events
         SET title = $1,
             description = $2,
             category = $3,
             date = $4,
             location = $5,
             total_seats = $6,
             available_seats = $7,
             price = $8,
             updated_at = NOW()
         WHERE id = $9
         RETURNING ${eventColumns}`,
        [
            title,
            description,
            category,
            date,
            location,
            totalSeats,
            availableSeats,
            price,
            id,
        ],
    );

    return result.rows[0];
};

export const deleteEvent = async (idParam: string, userId: number) => {
    const id = parseId(idParam);

    if (id === null) {
        throw new AppError(400, "Invalid event id");
    }

    const eventResult = await pool.query(
        "SELECT * FROM events WHERE id = $1",
        [id],
    );

    const event = eventResult.rows[0];

    if (!event) {
        throw new AppError(404, "Event not found");
    }

    if (event.organizer_id !== userId) {
        throw new AppError(403, "Forbidden: you are not the owner of this event");
    }

    const confirmedBookings = await pool.query(
        `SELECT id FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
         LIMIT 1`,
        [id],
    );

    if (confirmedBookings.rows.length > 0) {
        throw new AppError(400, "Cannot delete event with confirmed bookings");
    }

    await pool.query("DELETE FROM events WHERE id = $1", [id]);

    return null;
};
