import express from "express";
import authMiddleware from "../Middleware/authMiddleware.js";

import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../Controllers/notificationControllers.js";

const router = express.Router();

router.get("/", authMiddleware, getNotifications);

router.patch("/:notificationId/read", authMiddleware, markNotificationAsRead);

router.patch("/read-all", authMiddleware, markAllNotificationsAsRead);

export default router;
