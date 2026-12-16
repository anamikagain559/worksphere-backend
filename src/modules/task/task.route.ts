import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { TaskControllers } from "./task.controller";
import {
  addCommentZodSchema,
  createTaskZodSchema,
  moveTaskZodSchema,
  updateTaskZodSchema,
} from "./task.validation";

const router = Router();

const WRITE_ROLES = [
  TenantRole.WORKSPACE_OWNER,
  TenantRole.WORKSPACE_ADMIN,
  TenantRole.PROJECT_MANAGER,
  TenantRole.MEMBER,
];

router.post(
  "/:tenantSlug",
  checkAuth(),
  checkTenant(WRITE_ROLES),
  validateRequest(createTaskZodSchema),
  TaskControllers.createTask
);

router.get(
  "/:tenantSlug/project/:projectId",
  checkAuth(),
  checkTenant(),
  TaskControllers.getProjectTasks
);

router.patch(
  "/:tenantSlug/:taskId",
  checkAuth(),
  checkTenant(WRITE_ROLES),
  validateRequest(updateTaskZodSchema),
  TaskControllers.updateTask
);

router.patch(
  "/:tenantSlug/:taskId/move",
  checkAuth(),
  checkTenant(WRITE_ROLES),
  validateRequest(moveTaskZodSchema),
  TaskControllers.moveTask
);

router.post(
  "/:tenantSlug/:taskId/comments",
  checkAuth(),
  checkTenant(),
  validateRequest(addCommentZodSchema),
  TaskControllers.addComment
);

router.delete(
  "/:tenantSlug/:taskId",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  TaskControllers.deleteTask
);

export const TaskRoutes = router;
