# EventHive API

EventHive is an API for managing community events and booking tickets. Users can register as an attendee or an organizer. Organizers can manage their own events, and users can book tickets for events.

I made this project for Assignment 2 using Node.js, TypeScript, Express and PostgreSQL.

## Project links

- **GitHub repository:** https://github.com/SHsajjadhossain/eventhive-assignment-2
- **Live API:** https://eventhive-assignment-2.onrender.com
- **Interview video:** `https://drive.google.com/drive/folders/1WyOJ8otDngLww96Yxeb8V0rF07ggMsyv?usp=sharing`

## Technologies used

- Node.js 22.x or 24.x
- TypeScript with strict mode
- Express 5
- PostgreSQL
- `pg` package (native PostgreSQL driver)
- bcrypt for password hashing
- jsonwebtoken for JWT authentication
- tsup for building the project

I used raw SQL with parameterized values. I did not use an ORM.

## Main features

- User registration and login
- Two user roles: `attendee` and `organizer`
- Public event list and event search
- Get details of one event, including organizer information
- Organizers can create, update and delete their own events
- Users can book tickets for events
- Organizers cannot book tickets for their own events
- Users can see their own booking history
- Users can cancel their own bookings
- Available seats are updated after booking or cancellation
- An event cannot be deleted while it has confirmed bookings

## Project structure

```text
eventhive-assignment-2/
├── database/
│   └── schema.sql
├── src/
│   ├── config/
│   │   ├── db.ts
│   │   └── env.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.route.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.types.ts
│   │   ├── event/
│   │   │   ├── event.controller.ts
│   │   │   ├── event.route.ts
│   │   │   └── event.service.ts
│   │   └── booking/
│   │       ├── booking.controller.ts
│   │       ├── booking.route.ts
│   │       └── booking.service.ts
│   ├── types/
│   │   └── express.d.ts
│   ├── utils/
│   │   ├── app-error.ts
│   │   └── validation.ts
│   ├── app.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── .nvmrc
├── package.json
├── package-lock.json
├── tsconfig.json
└── tsup.config.ts
```

Each module has route, controller and service files. Routes handle the API paths, controllers handle requests and responses, and services contain the main logic and database queries. A separate repository layer was not added because it is optional in the assignment.

## Run the project on your computer

### 1. Install Node.js

Install Node.js 22.x or 24.x.

### 2. Download the project and install packages

```bash
git clone https://github.com/SHsajjadhossain/eventhive-assignment-2.git
cd eventhive-assignment-2
npm install
```

### 3. Create a PostgreSQL database

Create a PostgreSQL database named `eventhive`.

Run the SQL file to create the tables:

```bash
psql -d eventhive -f database/schema.sql
```

You can also open `database/schema.sql` and run its SQL commands using pgAdmin or the Neon SQL Editor.

The project uses these three tables:

- `users`
- `events`
- `bookings`

### 4. Set environment variables

Make a copy of `.env.example` and name it `.env`.

On Windows CMD:

```cmd
copy .env.example .env
```

On Git Bash or macOS/Linux:

```bash
cp .env.example .env
```

Open `.env` and add your own database URL and JWT secret:

```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/eventhive
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
```

For NeonDB, use the connection string from your Neon project instead of the local PostgreSQL URL.

Do not upload the real `.env` file to GitHub. Only `.env.example` should be uploaded.

### 5. Start the development server

```bash
npm run dev
```

The local server will run at:

```text
http://localhost:5000
```

### 6. Check and build the project

```bash
npm run typecheck
npm run build
npm start
```

## API information

The API prefix is:

```text
/api/v1
```

For local testing, the full base URL is:

```text
http://localhost:5000/api/v1
```

For live testing, use your Render service URL followed by `/api/v1`.

### API endpoint list

| No. | Method | Endpoint | Access |
|---:|---|---|---|
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer only |
| 4 | GET | `/api/v1/events` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Event owner (organizer) |
| 7 | DELETE | `/api/v1/events/:id` | Event owner (organizer) |
| 8 | POST | `/api/v1/bookings` | Logged-in user; cannot book own event |
| 9 | GET | `/api/v1/bookings` | Any logged-in user; own bookings only |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Booking owner |

## Authentication

Signup and login are public. The other protected endpoints need a JWT token.

After login, copy the token from `data.token` and send it in the `Authorization` header. Both formats are accepted:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

or

```text
Authorization: YOUR_JWT_TOKEN
```

The token contains the user's `id` and `role`.

## API details

### 1. User registration

**POST** `/api/v1/auth/signup`  
**Access:** Public

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

The `role` field is optional. If it is not sent, the role will be `attendee`. Allowed roles are `attendee` and `organizer`.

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

Possible errors: `400` for invalid input, `409` when the email is already registered.

### 2. User login

**POST** `/api/v1/auth/login`  
**Access:** Public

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

Possible errors: `400` for invalid input, `401` for an incorrect email or password. The same login error message is used for both cases.

### 3. Create an event

**POST** `/api/v1/events`  
**Access:** Organizer only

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

The API takes `organizer_id` from the logged-in user's token. It does not take the organizer ID from the request body. When an event is created, `available_seats` starts with the same value as `total_seats`.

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

Possible errors: `400` for invalid input, `401` for a missing or invalid token, `403` when the user is not an organizer.

### 4. Get all events and search events

**GET** `/api/v1/events`  
**Access:** Public

To get all events, send:

```text
GET /api/v1/events
```

An optional `search` query parameter can be used to search by event title or description:

```text
GET /api/v1/events?search=TypeScript
```

The search is case-insensitive and checks partial matches. Events are returned from newest to oldest. If there are no events, the API returns `200 OK` with an empty `data` array.

Success: **200 OK**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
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
  ]
}
```

### 5. Get one event by ID

**GET** `/api/v1/events/:id`  
**Access:** Public

Example:

```text
GET /api/v1/events/1
```

The response includes the event information and an `organizer` object with the organizer's `id`, `name` and `email`.

Success: **200 OK**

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

Possible errors: `400` for an invalid ID, `404` when the event does not exist.

### 6. Update an event

**PATCH** `/api/v1/events/:id`  
**Access:** The organizer who created the event

Example:

```text
PATCH /api/v1/events/1
```

Request body example:

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

At least one field must be sent. The allowed fields are `title`, `description`, `category`, `date`, `location`, `total_seats` and `price`. Only the sent fields are updated.

When `total_seats` is changed, the API counts the confirmed tickets first. It then sets `available_seats` to the new total seats minus the sold tickets. If the new total is lower than the number of sold tickets, the API returns `400`. Changing the event price does not change the price of existing bookings.

Success: **200 OK** with the updated event object in `data`. The event fields are the same as the Create Event response.

Possible errors: `400` for invalid input or an invalid seat adjustment, `401` for a missing or invalid token, `403` when the user is not the owner, `404` when the event does not exist.

### 7. Delete an event

**DELETE** `/api/v1/events/:id`  
**Access:** The organizer who created the event

Example:

```text
DELETE /api/v1/events/1
```

An event cannot be deleted if it has any confirmed bookings. If it has no confirmed bookings, it can be deleted. Any cancelled bookings for that event are removed by the database cascade rule.

Success: **200 OK**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Possible errors: `400` when confirmed bookings exist, `401` for a missing or invalid token, `403` when the user is not the owner, `404` when the event does not exist.

### 8. Book event tickets

**POST** `/api/v1/bookings`  
**Access:** Any logged-in user (attendee or organizer)

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks that the event exists, the event has not already passed, and enough seats are available. An organizer cannot book tickets for their own event. The total price is calculated by the API using the event price and the number of tickets.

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

Possible errors: `400` for invalid input, insufficient seats or an event that has passed; `401` for a missing or invalid token; `403` when an organizer tries to book their own event; `404` when the event does not exist.

### 9. Get the logged-in user's bookings

**GET** `/api/v1/bookings`  
**Access:** Any logged-in user

This endpoint returns only the bookings of the logged-in user. The newest booking is returned first. Event details are included inside the `event` object. If the user has no bookings, the API returns `200 OK` with `data: []`.

Success: **200 OK**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Possible error: `401` for a missing or invalid token.

### 10. Cancel a booking

**PATCH** `/api/v1/bookings/:id/cancel`  
**Access:** The user who owns the booking

Example:

```text
PATCH /api/v1/bookings/1/cancel
```

No request body is needed. The API checks that the booking exists and belongs to the logged-in user. A booking cannot be cancelled if it is already cancelled or if the event has already started. When a booking is cancelled, its tickets are added back to the event's available seats.

Success: **200 OK**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Possible errors: `400` for an invalid ID or an event that has passed, `401` for a missing or invalid token, `403` when the booking belongs to another user, `404` when the booking does not exist, `409` when the booking is already cancelled.

## Response format

Successful requests use this response format:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation errors use this format:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

Business rule errors return a clear message. The API does not send stack traces or raw SQL errors to the client.

## HTTP status codes

| Status | Meaning |
|---:|---|
| 200 | Request completed successfully |
| 201 | A new user, event or booking was created |
| 400 | Validation error or a business rule was not satisfied |
| 401 | Token is missing, expired or invalid |
| 403 | The user does not have permission to do this action |
| 404 | The requested event or booking was not found |
| 409 | Duplicate email or a conflicting booking state |
| 500 | Unexpected server or database error |

## Database rules

The database also checks important data rules:

- User email must be unique.
- User role must be `attendee` or `organizer`.
- Event total seats must be greater than zero.
- Available seats cannot be below zero or above total seats.
- Event price cannot be negative.
- Booking ticket count must be greater than zero.
- Booking status must be `confirmed` or `cancelled`.

The `created_at` and `updated_at` fields are set when records are created. `updated_at` is changed when an event or booking is updated.

## Deploy the project

I used NeonDB for PostgreSQL and Render for hosting the API.

### Database setup on NeonDB

1. Create a PostgreSQL project on [Neon](https://console.neon.tech/).
2. Open the Neon SQL Editor.
3. Run the SQL from `database/schema.sql`.
4. Open the Connect option and copy the connection string.
5. Use that connection string as the `DATABASE_URL` value on Render.

### API setup on Render

1. Push the project to the public GitHub repository.
2. Create a new **Web Service** on [Render](https://render.com/).
3. Connect the `eventhive-assignment-2` GitHub repository.
4. Select the `main` branch and keep the Root Directory empty.
5. Use these commands:

   **Build command**

   ```bash
   npm ci --include=dev && npm run typecheck && npm run build
   ```

   **Start command**

   ```bash
   npm start
   ```

6. Add these environment variables in Render:

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | Your NeonDB connection string |
   | `JWT_SECRET` | Your own long random secret |
   | `JWT_EXPIRES_IN` | `7d` |

   Render provides the `PORT` variable automatically. The application reads this value when it starts.

7. Deploy the service and wait for the deployment to finish.
8. Test the live API using Postman. Use the Render URL with `/api/v1` as the API base URL.

## Final submission

- **GitHub repository:** https://github.com/SHsajjadhossain/eventhive-assignment-2
- **Live API URL:** https://eventhive-assignment-2.onrender.com
- **Interview video:** `https://drive.google.com/drive/folders/1WyOJ8otDngLww96Yxeb8V0rF07ggMsyv?usp=sharing`
