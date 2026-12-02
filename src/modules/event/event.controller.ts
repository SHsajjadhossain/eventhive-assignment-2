import type { Request, Response } from "express";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent
} from "./event.service.js";
import { validateCreateEvent, validateId } from "../../utils/validation.js";

export async function createEventController(req: Request, res: Response) {
  const input = validateCreateEvent(req.body);
  const event = await createEvent(input, req.user!.id);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event
  });
}

export async function getAllEventsController(req: Request, res: Response) {
  const searchValue = req.query.search;

  if (searchValue !== undefined && typeof searchValue !== "string") {
    res.status(400).json({
      success: false,
      message: "Validation Error",
      errors: [{ field: "search", message: "Search must be a string" }]
    });
    return;
  }

  const events = await getAllEvents(searchValue as string | undefined);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events
  });
}

export async function getEventController(req: Request, res: Response) {
  const id = validateId(req.params.id);
  const event = await getEventById(id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event
  });
}

export async function updateEventController(req: Request, res: Response) {
  const id = validateId(req.params.id);
  const event = await updateEvent(id, req.user!.id, req.user!.role, req.body);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event
  });
}

export async function deleteEventController(req: Request, res: Response) {
  const id = validateId(req.params.id);
  await deleteEvent(id, req.user!.id, req.user!.role);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null
  });
}
