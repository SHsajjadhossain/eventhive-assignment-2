import { Router } from "express";
import {
  cancelBookingController,
  createBookingController,
  getUserBookingsController
} from "./booking.controller.js";
import { authenticate } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);
router.post("/", createBookingController);
router.get("/", getUserBookingsController);
router.patch("/:id/cancel", cancelBookingController);

export default router;
