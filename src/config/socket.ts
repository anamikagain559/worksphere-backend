import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";
import { envVars } from "./env";
import { verifyToken } from "../utils/jwt";

export interface PresenceUser {
  userId: string;
  name: string;
  email: string;
  socketId: string;
  activeTaskId?: string;
}

let ioInstance: Server | null = null;
const roomPresenceMap = new Map<string, Map<string, PresenceUser>>();

export const getIO = (): Server | null => ioInstance;

export const getRoomKey = (tenantId: string, projectId?: string) =>
  projectId ? `tenant:${tenantId}:project:${projectId}` : `tenant:${tenantId}`;

export const emitToProjectRoom = (
  tenantId: string,
  projectId: string,
  event: string,
  payload: unknown
) => {
  if (!ioInstance) return;
  ioInstance.to(getRoomKey(tenantId, projectId)).emit(event, payload);
};

export const emitToTenantRoom = (
  tenantId: string,
  event: string,
  payload: unknown
) => {
  if (!ioInstance) return;
  ioInstance.to(getRoomKey(tenantId)).emit(event, payload);
};

export const initSocketServer = (httpServer: HttpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: [envVars.FRONTEND_URL, "http://localhost:3000"],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  ioInstance.use((socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string) ||
        (socket.handshake.headers.authorization?.replace("Bearer ", "") as string);

      if (token) {
        const decoded = verifyToken(token, envVars.JWT_ACCESS_SECRET);
        socket.data.user = {
          userId: decoded.userId as string,
          name: (decoded.name as string) || (decoded.email as string),
          email: decoded.email as string,
        };
      } else {
        socket.data.user = {
          userId: socket.id,
          name: "Guest Viewer",
          email: "guest@worksphere.app",
        };
      }
      next();
    } catch {
      next(new Error("Invalid socket authentication token"));
    }
  });

  ioInstance.on("connection", (socket: Socket) => {
    const user = socket.data.user as { userId: string; name: string; email: string };

    // Join tenant-wide notification room
    socket.on("tenant:join", ({ tenantId }: { tenantId: string }) => {
      if (!tenantId) return;
      socket.join(getRoomKey(tenantId));
    });

    // Join project-scoped Kanban board room with live presence
    socket.on(
      "project:join",
      ({ tenantId, projectId }: { tenantId: string; projectId: string }) => {
        if (!tenantId || !projectId) return;
        const roomKey = getRoomKey(tenantId, projectId);
        socket.join(roomKey);

        if (!roomPresenceMap.has(roomKey)) {
          roomPresenceMap.set(roomKey, new Map());
        }
        roomPresenceMap.get(roomKey)!.set(socket.id, {
          ...user,
          socketId: socket.id,
        });

        ioInstance?.to(roomKey).emit("presence:update", {
          roomKey,
          users: Array.from(roomPresenceMap.get(roomKey)!.values()),
        });
      }
    );

    socket.on(
      "project:leave",
      ({ tenantId, projectId }: { tenantId: string; projectId: string }) => {
        if (!tenantId || !projectId) return;
        const roomKey = getRoomKey(tenantId, projectId);
        socket.leave(roomKey);
        roomPresenceMap.get(roomKey)?.delete(socket.id);
        ioInstance?.to(roomKey).emit("presence:update", {
          roomKey,
          users: Array.from(roomPresenceMap.get(roomKey)?.values() || []),
        });
      }
    );

    // Broadcast typing / active task focus indicator
    socket.on(
      "task:focus",
      ({
        tenantId,
        projectId,
        taskId,
      }: {
        tenantId: string;
        projectId: string;
        taskId?: string;
      }) => {
        const roomKey = getRoomKey(tenantId, projectId);
        const roomUsers = roomPresenceMap.get(roomKey);
        if (roomUsers && roomUsers.has(socket.id)) {
          const current = roomUsers.get(socket.id)!;
          roomUsers.set(socket.id, { ...current, activeTaskId: taskId });
          ioInstance?.to(roomKey).emit("presence:update", {
            roomKey,
            users: Array.from(roomUsers.values()),
          });
        }
      }
    );

    socket.on("disconnect", () => {
      for (const [roomKey, usersMap] of roomPresenceMap.entries()) {
        if (usersMap.delete(socket.id)) {
          ioInstance?.to(roomKey).emit("presence:update", {
            roomKey,
            users: Array.from(usersMap.values()),
          });
        }
      }
    });
  });

  return ioInstance;
};
