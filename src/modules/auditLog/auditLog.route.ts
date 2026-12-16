import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { AuditLogControllers } from "./auditLog.controller";

const router = Router();

router.get(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  AuditLogControllers.getTenantAuditLogs
);

export const AuditLogRoutes = router;
