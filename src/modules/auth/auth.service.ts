import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import config from "../../config/env";
import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { isNonEmptyString, isValidEmail } from "../../utils/helpers";

export const signup = async (body: any) => {
    const errors: { field: string; message: string }[] = [];

    if (!isNonEmptyString(body?.name)) {
        errors.push({ field: "name", message: "Name is required" });
    }

    if (!isValidEmail(body?.email)) {
        errors.push({ field: "email", message: "A valid email is required" });
    }

    if (typeof body?.password !== "string" || body.password === "") {
        errors.push({ field: "password", message: "Password is required" });
    }

    let role = "attendee";
    if (body?.role !== undefined) {
        if (body.role !== "attendee" && body.role !== "organizer") {
            errors.push({
                field: "role",
                message: "Role must be either 'attendee' or 'organizer'",
            });
        } else {
            role = body.role;
        }
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const name = body.name.trim();
    const email = body.email.trim();

    const existingUser = await pool.query(
        "SELECT id FROM users WHERE email = $1",
        [email],
    );

    if (existingUser.rows.length > 0) {
        throw new AppError(409, "Email already registered");
    }

    const hashedPassword = await bcrypt.hash(body.password, 10);

    const result = await pool.query(
        `INSERT INTO users (name, email, password, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role, created_at, updated_at`,
        [name, email, hashedPassword, role],
    );

    return result.rows[0];
};

export const login = async (body: any) => {
    const errors: { field: string; message: string }[] = [];

    if (!isValidEmail(body?.email)) {
        errors.push({ field: "email", message: "A valid email is required" });
    }

    if (typeof body?.password !== "string" || body.password === "") {
        errors.push({ field: "password", message: "Password is required" });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
        body.email.trim(),
    ]);

    const user = result.rows[0];

    if (!user) {
        throw new AppError(401, "Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(
        body.password,
        user.password,
    );

    if (!passwordMatches) {
        throw new AppError(401, "Invalid email or password");
    }

    const token = jwt.sign(
        { id: user.id, role: user.role },
        config.jwtSecret,
        { expiresIn: config.jwtExpiresIn as any },
    );

    return {
        token: token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    };
};
