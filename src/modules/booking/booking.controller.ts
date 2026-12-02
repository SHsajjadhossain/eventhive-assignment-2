import type { Request, Response } from "express";
import {
  cancelBooking,
  createBooking,
  getUserBookings
} from "./booking.service.js";
import { validateBooking, validateId } from "../../utils/validation.js";

export async function createBookingController(req: Request, res: Response) {
  const input = validateBooking(req.body);
  const booking = await createBooking(input, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking
  });
}

export async function getUserBookingsController(req: Request, res: Response) {
  const bookings = await getUserBookings(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings
  });
}

export async function cancelBookingController(req: Request, res: Response) {
  const id = validateId(req.params.id);
  const booking = await cancelBooking(id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking
  });
}
