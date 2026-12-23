import { Router } from "express";
import { auth, allowRoles } from "../../middleware/auth.middleware";
import * as eventController from "./event.controller";

const router = Router();

router.get("/", eventController.getAllEvents);
router.post(
    "/",
    auth,
    allowRoles("organizer"),
    eventController.createEvent,
);
router.get("/:id", eventController.getEventById);
router.patch(
    "/:id",
    auth,
    allowRoles("organizer"),
    eventController.updateEvent,
);
router.delete(
    "/:id",
    auth,
    allowRoles("organizer"),
    eventController.deleteEvent,
);

export default router;
