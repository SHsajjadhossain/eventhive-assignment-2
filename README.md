# EventHive API

EventHive is a beginner-friendly REST API for community events and ticket booking. It is built with Node.js, TypeScript, Express 5 and PostgreSQL.

## Project details

- **Project:** EventHive – Event & Ticket Booking Platform
- **Runtime:** Node.js 22.x or 24.x
- **Language:** TypeScript (`strict: true`)
- **Backend:** Express 5
- **Database:** PostgreSQL with the native `pg` driver
- **Authentication:** JWT
- **Password hashing:** bcrypt (10 salt rounds)
- **SQL:** Parameterized queries; no ORM is used

## Project links

- **GitHub repository:** Add your public GitHub repository URL here.
- **Live API URL:** Add your deployed API URL here after deployment.
- **Interview video:** Add your interview video link here.

These links are left as placeholders because the repository, deployment account and interview video belong to the project owner.

## Features

- Attendee and organizer registration and login.
- Public event list, search and event details.
- Organizers can create, update and delete their own events.
- Attendees can book tickets and see their booking history.
- Organizers cannot book tickets for their own events.
- Ticket inventory is updated when a booking is created or cancelled.
- Event updates recalculate available seats when `total_seats` changes.
- Events with confirmed bookings cannot be deleted.
- JWT authorization supports both `Bearer <token>` and a raw token in the `Authorization` header.

## Folder structure

```text
 eventhive-api/
 ├── database/
 │   └── schema.sql
 ├── src/
 │   ├── app.ts
 │   ├── server.ts
 │   ├── config/
 │   │   ├── db.ts
 │   │   └── env.ts
 │   ├── middleware/
 │   │   ├── auth.middleware.ts
 │   │   └── error.middleware.ts
 │   ├── modules/
 │   │   ├── auth/
 │   │   ├── event/
 │   │   └── booking/
 │   ├── types/
 │   │   └── express.d.ts
 │   └── utils/
 │       ├── app-error.ts
 │       └── validation.ts
 ├── .env.example
 ├── package.json
 ├── tsconfig.json
 └── tsup.config.ts
```

Each feature has its own route, controller and service file. The service files contain the database queries and business rules. A separate repository layer was not added because it is optional in the assignment.

## Run the project locally

### 1. Install Node.js

Use Node.js 22.x or 24.x.

### 2. Install dependencies

```bash
npm install
```

### 3. Create a PostgreSQL database

Create a database named `eventhive` (or choose another name). Then run the SQL file in that database:

```bash
psql -d eventhive -f database/schema.sql
```

You can also copy and run the SQL statements from `database/schema.sql` in pgAdmin or your PostgreSQL query tool.

### 4. Configure environment variables

Copy `.env.example` to `.env` and update the values:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/eventhive
JWT_SECRET=change_this_to_a_long_random_secret
JWT_EXPIRES_IN=7d
```

Do not upload the real `.env` file to GitHub.

### 5. Start in development mode

```bash
npm run dev
```

The server will run at `http://localhost:5000`.

### 6. Build and start

```bash
npm run typecheck
npm run build
npm start
```

## API base URL

```text
http://localhost:5000/api/v1
```

All request body keys use `snake_case`, as required.

## Authentication endpoints

### 1. Register a user

`POST /auth/signup` — Public

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional. If it is omitted, the user is registered as an `attendee`.

Success: **201 Created**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure, `409` email already registered.

### 2. Login

`POST /auth/login` — Public

Request body:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success: **200 OK**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "YOUR_JWT_TOKEN",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure, `401` invalid email or password. The same message is used for both incorrect email and password.

## Event endpoints

For protected routes, send either of these headers:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

or

```text
Authorization: YOUR_JWT_TOKEN
```

### 3. Create event

`POST /events` — Organizer only

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

The organizer ID is taken from the verified JWT, not from the request body. `available_seats` is initialized with `total_seats`.

Success: **201 Created**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure, `401` missing/invalid token, `403` caller is not an organizer.

### 4. Get all events and search

`GET /events` — Public

Optional query parameter: `search`.

Example:

```text
GET /api/v1/events?search=TypeScript
```

Search checks the event title and description with a case-insensitive partial match. Results are ordered by `created_at` descending. An empty result returns `200 OK` with `data: []`.

Success: **200 OK**. `data` is an array of event objects. Each object contains `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at` and `updated_at`.

### 5. Get one event

`GET /events/:id` — Public

Example: `GET /api/v1/events/1`

The response includes the organizer object (`id`, `name`, `email`) inside the event data.

Success: **200 OK**. The `data` object contains all event fields and this nested organizer object:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid ID, `404` event not found.

### 6. Update event

`PATCH /events/:id` — The organizer who created the event only

At least one of these fields must be provided: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

Example body:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Only sent fields are changed. When `total_seats` changes, the API counts confirmed tickets and calculates `available_seats = new_total_seats - sold_tickets`. The request is rejected with `400` if the new total is lower than the number of confirmed tickets. Changing the event price does not change existing booking totals.

Success: **200 OK** with the updated event object in `data`, using the same fields as the Create Event response.

Errors: `400` validation/seat rule failure, `401` missing/invalid token, `403` not the owner or wrong role, `404` event not found.

### 7. Delete event

`DELETE /events/:id` — The organizer who created the event only

An event cannot be deleted when it has any confirmed bookings. When there are no confirmed bookings, the event is deleted and its cancelled bookings are removed by the database cascade rule.

Success: **200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings, `401` missing/invalid token, `403` not the owner or wrong role, `404` event not found.

## Booking endpoints

### 8. Book event tickets

`POST /bookings` — Any authenticated user (attendee or organizer)

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks that the event exists, the user is not booking their own event, the event has not passed and enough seats are available. It calculates `total_price` automatically.

Success: **201 Created**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation/insufficient seats/event already passed, `401` missing/invalid token, `403` organizer booking own event, `404` event not found.

### 9. Get current user's bookings

`GET /bookings` — Any authenticated user

Only bookings belonging to the logged-in user are returned, newest first. Event details are included as a nested object. If there are no bookings, the API returns `200 OK` with `data: []`.

Success: **200 OK**. Each booking in `data` contains `id`, `event` (`id`, `title`, `date`, `location`), `tickets_booked`, `total_price`, `status` and `created_at`.

Errors: `401` missing/invalid token.

### 10. Cancel booking

`PATCH /bookings/:id/cancel` — The user who owns the booking

The API checks that the booking exists and belongs to the logged-in user. It cannot be cancelled twice or after the event has started. On successful cancellation, the booking status becomes `cancelled` and the seats are added back to the event.

Success: **200 OK** with the updated booking in `data`. It contains `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at` and `updated_at`.

Errors: `400` invalid ID/event already passed, `401` missing/invalid token, `403` booking belongs to another user, `404` booking not found, `409` already cancelled.

## Standard response format

Successful responses use this structure:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation errors use this structure:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be a positive integer"
    }
  ]
}
```

Unexpected errors return a generic `500 Internal Server Error` message. Stack traces and raw SQL errors are not sent to the client.

## Deployment guide (Render + Neon)

### PostgreSQL on Neon

1. Create a PostgreSQL project in Neon.
2. Copy the connection string from the Neon dashboard.
3. Keep the SSL option enabled in the connection string if Neon provides it.
4. Run `database/schema.sql` against the Neon database.

### API on Render

1. Push this project to a public GitHub repository.
2. In Render, create a new **Web Service** and connect the repository.
3. Select the Node environment.
4. Set the build command to `npm install && npm run build`.
5. Set the start command to `npm start`.
6. Add these environment variables in Render:
   - `NODE_ENV=production`
   - `DATABASE_URL` = your Neon PostgreSQL connection string
   - `JWT_SECRET` = a long random secret
   - `JWT_EXPIRES_IN=7d`
   - `PORT` is provided by Render; the application uses it automatically.
7. Deploy the service and copy the public URL into the Project links section above.

## Notes

- All SQL values are sent using PostgreSQL parameters (`$1`, `$2`, and so on).
- Dynamic event update column names are selected only from a fixed allow-list; request values are still parameterized.
- Booking, cancellation, event update and event deletion use database transactions and row locks so seat counts are not accidentally overbooked during simultaneous requests.
- Database constraints also protect important values such as role, ticket count, seat count and price.
