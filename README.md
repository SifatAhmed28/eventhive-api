# EventHive – Event & Ticket Booking Platform

A modular, feature-based backend for managing community events, seat-count ticket reservations, and role-based event organization.

## Tech Stack

- Node.js (LTS) + TypeScript (strict mode)
- Express.js 5
- PostgreSQL with native `pg` (`Pool`) and raw parameterized SQL
- `bcrypt` for password hashing
- `jsonwebtoken` for JWT authentication

## Project Structure

```text
src/
├── app.ts
├── server.ts
├── config/
│   ├── db.ts
│   └── env.ts
├── middleware/
│   ├── auth.middleware.ts
│   └── error.middleware.ts
├── types/
│   └── express.d.ts
├── utils/
│   ├── AppError.ts
│   ├── helpers.ts
│   └── responseSend.ts
└── modules/
    ├── auth/
    ├── event/
    └── booking/
```

Each module follows a simple layered architecture: `route` → `controller` → `service`. Validation is done with plain `if` checks inside the services.

## Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/database?sslmode=require
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

## API Overview

Base URL: `/api/v1`

### Auth

| Method | Endpoint       | Access | Description                                                 |
| :----- | :------------- | :----- | :---------------------------------------------------------- |
| POST   | `/auth/signup` | Public | Register a new user (`attendee` by default, or `organizer`) |
| POST   | `/auth/login`  | Public | Log in and receive a JWT                                    |

### Events

| Method | Endpoint      | Access      | Description                                                          |
| :----- | :------------ | :---------- | :------------------------------------------------------------------- |
| POST   | `/events`     | Organizer   | Create an event                                                      |
| GET    | `/events`     | Public      | List events (optional `?search=` on title/description)               |
| GET    | `/events/:id` | Public      | Get a single event with organizer details                            |
| PATCH  | `/events/:id` | Event owner | Update event fields (recalculates `available_seats` on seat changes) |
| DELETE | `/events/:id` | Event owner | Delete an event without confirmed bookings                           |

### Bookings

| Method | Endpoint               | Access        | Description                        |
| :----- | :--------------------- | :------------ | :--------------------------------- |
| POST   | `/bookings`            | Authenticated | Book tickets for an event          |
| GET    | `/bookings`            | Authenticated | Get the current user's bookings    |
| PATCH  | `/bookings/:id/cancel` | Booking owner | Cancel a booking and restore seats |

Protected endpoints accept the token either as `Authorization: Bearer <token>` or `Authorization: <token>`.

## Response Format

Success:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "email", "message": "A valid email is required" }]
}
```
