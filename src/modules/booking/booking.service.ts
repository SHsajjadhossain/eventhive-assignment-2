import { pool, runTransaction } from "../../config/db.js";
import { AppError } from "../../utils/app-error.js";
import type { BookingInput } from "../../utils/validation.js";

export async function createBooking(input: BookingInput, attendeeId: number) {
  return runTransaction(async (client) => {
    const eventResult = await client.query(
      "SELECT id, organizer_id, date, price, available_seats FROM events WHERE id = $1 FOR UPDATE",
      [input.event_id]
    );

    const event = eventResult.rows[0] as
      | { id: number; organizer_id: number; date: Date | string; price: string; available_seats: number }
      | undefined;

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Tickets cannot be booked because the event has already passed");
    }

    if (Number(event.available_seats) < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    const totalPrice = (Number(event.price) * input.tickets_booked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [input.tickets_booked, input.event_id]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [input.event_id, attendeeId, input.tickets_booked, totalPrice]
    );

    return bookingResult.rows[0];
  });
}

export async function getUserBookings(userId: number) {
  const result = await pool.query(
    `SELECT
       b.id,
       e.id AS event_id,
       e.title AS event_title,
       e.date AS event_date,
       e.location AS event_location,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((booking) => ({
    id: booking.id,
    event: {
      id: booking.event_id,
      title: booking.event_title,
      date: new Date(booking.event_date).toISOString(),
      location: booking.event_location
    },
    tickets_booked: booking.tickets_booked,
    total_price: booking.total_price,
    status: booking.status,
    created_at: booking.created_at
  }));
}

export async function cancelBooking(bookingId: number, userId: number) {
  return runTransaction(async (client) => {
    // First read the event id so that the event row can be locked before the booking row.
    const bookingLookup = await client.query(
      "SELECT event_id FROM bookings WHERE id = $1",
      [bookingId]
    );

    if (bookingLookup.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const eventId = Number(bookingLookup.rows[0].event_id);

    const eventResult = await client.query(
      "SELECT id, date FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Booking not found");
    }

    const bookingResult = await client.query(
      `SELECT id, event_id, attendee_id, tickets_booked, total_price,
              status, created_at, updated_at
       FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );

    const booking = bookingResult.rows[0] as
      | { id: number; event_id: number; attendee_id: number; tickets_booked: number; status: string }
      | undefined;

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (Number(booking.attendee_id) !== userId) {
      throw new AppError(403, "You are not allowed to cancel this booking");
    }

    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    const event = eventResult.rows[0] as { id: number; date: Date | string };

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "A booking cannot be cancelled after the event has started");
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [bookingId]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, eventId]
    );

    return updatedBooking.rows[0];
  });
}
