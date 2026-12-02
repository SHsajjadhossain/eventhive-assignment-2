import type { QueryResultRow } from "pg";
import { pool, runTransaction } from "../../config/db.js";
import { AppError } from "../../utils/app-error.js";
import { validateUpdateEvent, type EventInput } from "../../utils/validation.js";

type EventRow = QueryResultRow & {
  id: number;
  organizer_id: number;
  date: Date | string;
  total_seats: number;
  available_seats: number;
};

export async function createEvent(input: EventInput, organizerId: number) {
  const result = await pool.query(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      organizerId
    ]
  );

  return result.rows[0];
}

export async function getAllEvents(search?: string) {
  const searchValue = search === undefined ? null : `%${search}%`;

  const result = await pool.query(
    `SELECT id, title, description, category, date, location,
            total_seats, available_seats, price, organizer_id, created_at, updated_at
     FROM events
     WHERE ($1::text IS NULL OR title ILIKE $1 OR description ILIKE $1)
     ORDER BY created_at DESC`,
    [searchValue]
  );

  return result.rows;
}

export async function getEventById(id: number) {
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            json_build_object(
              'id', u.id,
              'name', u.name,
              'email', u.email
            ) AS organizer,
            e.created_at, e.updated_at
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
}

export async function updateEvent(
  id: number,
  userId: number,
  userRole: "attendee" | "organizer",
  body: unknown
) {
  return runTransaction(async (client) => {
    const eventResult = await client.query<EventRow>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (userRole !== "organizer") {
      throw new AppError(403, "You are not allowed to update this event");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You are not allowed to update this event");
    }

    // Validate the update body after checking that the event exists and belongs to the user.
    const input = validateUpdateEvent(body);
    const updateData: Record<string, unknown> = { ...input };

    if (input.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );

      const sold = Number(soldResult.rows[0].sold);
      const availableSeats = input.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(400, "Total seats cannot be less than tickets already sold");
      }

      updateData.available_seats = availableSeats;
    }

    const columnNames: Record<string, string> = {
      title: "title",
      description: "description",
      category: "category",
      date: "date",
      location: "location",
      total_seats: "total_seats",
      available_seats: "available_seats",
      price: "price"
    };

    const values: unknown[] = [];
    const setParts: string[] = [];

    for (const [field, value] of Object.entries(updateData)) {
      const column = columnNames[field];
      if (column) {
        values.push(value);
        setParts.push(`${column} = $${values.length}`);
      }
    }

    setParts.push("updated_at = NOW()");
    values.push(id);

    const updatedResult = await client.query(
      `UPDATE events
       SET ${setParts.join(", ")}
       WHERE id = $${values.length}
       RETURNING *`,
      values
    );

    return updatedResult.rows[0];
  });
}

export async function deleteEvent(
  id: number,
  userId: number,
  userRole: "attendee" | "organizer"
) {
  return runTransaction(async (client) => {
    const eventResult = await client.query<EventRow>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );

    const event = eventResult.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (userRole !== "organizer") {
      throw new AppError(403, "You are not allowed to delete this event");
    }

    if (event.organizer_id !== userId) {
      throw new AppError(403, "You are not allowed to delete this event");
    }

    const bookingResult = await client.query(
      `SELECT id FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [id]
    );

    if (bookingResult.rows.length > 0) {
      throw new AppError(400, "Event cannot be deleted because it has confirmed bookings");
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
    return null;
  });
}
