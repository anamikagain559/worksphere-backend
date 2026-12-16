import { createServer, Server } from "http";
import mongoose from "mongoose";
import app from "./app";
import { envVars } from "./config/env";
import { initSocketServer } from "./config/socket";
import {
  startDeadlineReminderScheduler,
  stopDeadlineReminderScheduler,
} from "./utils/deadlineReminder";
import { seedSuperAdmin } from "./utils/seedSuperAdmin";

let httpServer: Server;

const startServer = async () => {
  try {
    await mongoose.connect(envVars.DB_URL);
    console.log("[DB] Connected to MongoDB successfully");

    await seedSuperAdmin();

    httpServer = createServer(app);
    initSocketServer(httpServer);
    startDeadlineReminderScheduler();

    httpServer.listen(Number(envVars.PORT), () => {
      console.log(
        `[WorkSphere API] Running on http://localhost:${envVars.PORT} (Socket.IO enabled)`
      );
    });
  } catch (error) {
    console.error("[WorkSphere API] Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection detected. Shutting down...", err);
  stopDeadlineReminderScheduler();
  if (httpServer) {
    httpServer.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

process.on("SIGTERM", () => {
  console.log("SIGTERM received. Shutting down gracefully...");
  stopDeadlineReminderScheduler();
  if (httpServer) {
    httpServer.close(() => process.exit(0));
  }
});
