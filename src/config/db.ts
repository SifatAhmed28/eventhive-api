import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
    connectionString: config.databaseUrl,
});

// Create the tables when the server starts.
export const initDB = async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(255) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS events(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date TIMESTAMP NOT NULL,
            location VARCHAR(255) NOT NULL,
            total_seats INT NOT NULL CHECK (total_seats > 0),
            available_seats INT NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats),
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings(
            id SERIAL PRIMARY KEY,
            event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
            total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
            status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
    `);

    // Fix old constraints if the tables were created by an older version.
    await pool.query(`
        ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
        ALTER TABLE users ADD CONSTRAINT users_role_check
            CHECK (role IN ('attendee', 'organizer'));
        ALTER TABLE users ALTER COLUMN role SET DEFAULT 'attendee';

        ALTER TABLE events DROP CONSTRAINT IF EXISTS events_organizer_id_fkey;
        ALTER TABLE events ADD CONSTRAINT events_organizer_id_fkey
            FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE CASCADE;

        ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_event_id_fkey;
        ALTER TABLE bookings ADD CONSTRAINT bookings_event_id_fkey
            FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;

        ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_total_price_check;
        ALTER TABLE bookings ADD CONSTRAINT bookings_total_price_check
            CHECK (total_price >= 0);
    `);
};
