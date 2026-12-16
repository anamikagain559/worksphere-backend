import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { GuestPortalControllers } from "./guestPortal.controller";

const router = Router();

// Public tokenized client routes
router.get("/public/:token", GuestPortalControllers.getPublicPortalData);
router.post(
  "/public/:token/tasks/:taskId/comments",
  GuestPortalControllers.addClientComment
);

// Authenticated tenant admin/PM routes
router.get(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  GuestPortalControllers.getTenantPortals
);

router.post(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  GuestPortalControllers.createPortal
);

router.patch(
  "/:tenantSlug/:portalId/revoke",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  GuestPortalControllers.revokePortal
);

export const GuestPortalRoutes = router;
