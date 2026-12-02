import { Router } from "express";
import {
  createEventController,
  deleteEventController,
  getAllEventsController,
  getEventController,
  updateEventController
} from "./event.controller.js";
import { authenticate, requireOrganizer } from "../../middleware/auth.middleware.js";

const router = Router();

router.get("/", getAllEventsController);
router.get("/:id", getEventController);
router.post("/", authenticate, requireOrganizer, createEventController);
router.patch("/:id", authenticate, updateEventController);
router.delete("/:id", authenticate, deleteEventController);

export default router;
