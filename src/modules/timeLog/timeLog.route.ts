import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { TimeLogControllers } from "./timeLog.controller";
import {
  manualTimeLogZodSchema,
  startTimerZodSchema,
} from "./timeLog.validation";

const router = Router();

const TRACKING_ROLES = [
  TenantRole.WORKSPACE_OWNER,
  TenantRole.WORKSPACE_ADMIN,
  TenantRole.PROJECT_MANAGER,
  TenantRole.MEMBER,
];

router.get("/:tenantSlug", checkAuth(), checkTenant(), TimeLogControllers.getTimeLogs);

router.get(
  "/:tenantSlug/export/csv",
  checkAuth(),
  checkTenant(),
  TimeLogControllers.exportTimeLogsCsv
);

router.get(
  "/:tenantSlug/export/pdf",
  checkAuth(),
  checkTenant(),
  TimeLogControllers.exportTimeLogsPdf
);

router.post(
  "/:tenantSlug/start",
  checkAuth(),
  checkTenant(TRACKING_ROLES),
  validateRequest(startTimerZodSchema),
  TimeLogControllers.startTimer
);

router.post(
  "/:tenantSlug/:timeLogId/stop",
  checkAuth(),
  checkTenant(TRACKING_ROLES),
  TimeLogControllers.stopTimer
);

router.post(
  "/:tenantSlug/manual",
  checkAuth(),
  checkTenant(TRACKING_ROLES),
  validateRequest(manualTimeLogZodSchema),
  TimeLogControllers.logManualTime
);

export const TimeLogRoutes = router;
