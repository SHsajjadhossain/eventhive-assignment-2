export type UserRole = "attendee" | "organizer";

export type UserRecord = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: Date;
  updated_at?: Date;
};
