import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { NotificationControllers } from "./notification.controller";

const router = Router();

router.get(
  "/:tenantSlug",
  checkAuth(),
  checkTenant(),
  NotificationControllers.getTenantNotifications
);

router.patch(
  "/:tenantSlug/read-all",
  checkAuth(),
  checkTenant(),
  NotificationControllers.markAllRead
);

router.get(
  "/:tenantSlug/webhooks",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  NotificationControllers.getTenantWebhooks
);

router.post(
  "/:tenantSlug/webhooks",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  NotificationControllers.createWebhook
);

router.delete(
  "/:tenantSlug/webhooks/:webhookId",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  NotificationControllers.deleteWebhook
);

router.post(
  "/:tenantSlug/reminders/check",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  NotificationControllers.triggerDeadlineReminders
);

export const NotificationRoutes = router;
