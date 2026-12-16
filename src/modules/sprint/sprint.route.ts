import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { SprintControllers } from "./sprint.controller";
import { createSprintZodSchema } from "./sprint.validation";

const router = Router();

router.post(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  validateRequest(createSprintZodSchema),
  SprintControllers.createSprint
);

router.get(
  "/:tenantSlug/project/:projectId",
  checkAuth(),
  checkTenant(),
  SprintControllers.getProjectSprints
);

router.post(
  "/:tenantSlug/:sprintId/start",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  SprintControllers.startSprint
);

router.post(
  "/:tenantSlug/:sprintId/complete",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  SprintControllers.completeSprint
);

router.get(
  "/:tenantSlug/:sprintId/burndown",
  checkAuth(),
  checkTenant(),
  SprintControllers.getSprintBurndown
);

export const SprintRoutes = router;
