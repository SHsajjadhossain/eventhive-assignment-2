import { AppError, type FieldError } from "./app-error.js";

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  role: "attendee" | "organizer";
};

export type EventInput = {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
};

export type EventUpdateInput = Partial<EventInput>;

export type BookingInput = {
  event_id: number;
  tickets_booked: number;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validationError(errors: FieldError[]): never {
  throw new AppError(400, "Validation Error", errors);
}

function getBody(body: unknown): Record<string, unknown> {
  if (!isObject(body)) {
    validationError([{ field: "body", message: "Request body must be an object" }]);
  }

  return body;
}

function requiredString(
  body: Record<string, unknown>,
  field: string,
  errors: FieldError[]
): string {
  const value = body[field];

  if (typeof value !== "string" || value.trim().length === 0) {
    errors.push({ field, message: "This field is required and must be a string" });
    return "";
  }

  return value.trim();
}

function positiveInteger(
  value: unknown,
  field: string,
  errors: FieldError[]
): number {
  const isValidType =
    typeof value === "number" || (typeof value === "string" && value.trim() !== "");
  const numberValue = typeof value === "number" ? value : Number(value);

  if (!isValidType || !Number.isInteger(numberValue) || numberValue <= 0) {
    errors.push({ field, message: "Must be a positive integer" });
    return 0;
  }

  return numberValue;
}

function nonNegativeNumber(
  value: unknown,
  field: string,
  errors: FieldError[]
): number {
  const isValidType =
    typeof value === "number" || (typeof value === "string" && value.trim() !== "");
  const numberValue = typeof value === "number" ? value : Number(value);

  if (!isValidType || !Number.isFinite(numberValue) || numberValue < 0) {
    errors.push({ field, message: "Must be a number greater than or equal to 0" });
    return 0;
  }

  const roundedValue = Math.round((numberValue + Number.EPSILON) * 100) / 100;
  if (Math.abs(numberValue - roundedValue) > 0.000001) {
    errors.push({ field, message: "Must have no more than 2 decimal places" });
    return 0;
  }

  return roundedValue;
}

export function validateSignup(bodyValue: unknown): SignupInput {
  const body = getBody(bodyValue);
  const errors: FieldError[] = [];
  const name = requiredString(body, "name", errors);
  const email = requiredString(body, "email", errors).toLowerCase();
  const password = requiredString(body, "password", errors);
  const roleValue = body.role === undefined ? "attendee" : body.role;

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({ field: "email", message: "Please provide a valid email address" });
  }

  if (roleValue !== "attendee" && roleValue !== "organizer") {
    errors.push({ field: "role", message: "Role must be attendee or organizer" });
  }

  if (errors.length > 0) {
    validationError(errors);
  }

  return {
    name,
    email,
    password,
    role: roleValue as "attendee" | "organizer"
  };
}

export function validateLogin(bodyValue: unknown): { email: string; password: string } {
  const body = getBody(bodyValue);
  const errors: FieldError[] = [];
  const email = requiredString(body, "email", errors).toLowerCase();
  const password = requiredString(body, "password", errors);

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push({ field: "email", message: "Please provide a valid email address" });
  }

  if (errors.length > 0) {
    validationError(errors);
  }

  return { email, password };
}

const eventFields = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
] as const;

export function validateCreateEvent(bodyValue: unknown): EventInput {
  const body = getBody(bodyValue);
  const errors: FieldError[] = [];
  const title = requiredString(body, "title", errors);
  const description = requiredString(body, "description", errors);
  const category = requiredString(body, "category", errors);
  const date = requiredString(body, "date", errors);
  const location = requiredString(body, "location", errors);
  const total_seats = positiveInteger(body.total_seats, "total_seats", errors);
  const price = nonNegativeNumber(body.price, "price", errors);

  if (date && Number.isNaN(Date.parse(date))) {
    errors.push({ field: "date", message: "Please provide a valid date" });
  }

  if (errors.length > 0) {
    validationError(errors);
  }

  return { title, description, category, date, location, total_seats, price };
}

export function validateUpdateEvent(bodyValue: unknown): EventUpdateInput {
  const body = getBody(bodyValue);
  const errors: FieldError[] = [];
  const keys = Object.keys(body);

  if (keys.length === 0) {
    validationError([{ field: "body", message: "At least one field is required" }]);
  }

  for (const key of keys) {
    if (!eventFields.includes(key as (typeof eventFields)[number])) {
      errors.push({ field: key, message: "This field cannot be updated" });
    }
  }

  const data: EventUpdateInput = {};

  for (const field of eventFields) {
    if (!(field in body)) {
      continue;
    }

    if (field === "total_seats") {
      data.total_seats = positiveInteger(body[field], field, errors);
    } else if (field === "price") {
      data.price = nonNegativeNumber(body[field], field, errors);
    } else {
      const value = requiredString(body, field, errors);
      if (field === "date" && value && Number.isNaN(Date.parse(value))) {
        errors.push({ field: "date", message: "Please provide a valid date" });
      }
      (data as unknown as Record<string, string | number>)[field] = value;
    }
  }

  if (errors.length > 0) {
    validationError(errors);
  }

  return data;
}

export function validateBooking(bodyValue: unknown): BookingInput {
  const body = getBody(bodyValue);
  const errors: FieldError[] = [];
  const event_id = positiveInteger(body.event_id, "event_id", errors);
  const tickets_booked = positiveInteger(body.tickets_booked, "tickets_booked", errors);

  if (errors.length > 0) {
    validationError(errors);
  }

  return { event_id, tickets_booked };
}

export function validateId(idValue: string | string[]): number {
  if (typeof idValue !== "string") {
    throw new AppError(400, "Invalid id");
  }

  const id = Number(idValue);

  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid id");
  }

  return id;
}
