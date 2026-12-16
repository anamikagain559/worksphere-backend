import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { TenantControllers } from "./tenant.controller";
import {
  createTenantZodSchema,
  updateSubscriptionZodSchema,
  updateTenantZodSchema,
} from "./tenant.validation";

const router = Router();

router.post(
  "/",
  checkAuth(),
  validateRequest(createTenantZodSchema),
  TenantControllers.createTenant
);

router.get("/my-workspaces", checkAuth(), TenantControllers.getMyTenants);

router.get(
  "/:tenantSlug/overview",
  checkAuth(),
  checkTenant(),
  TenantControllers.getTenantOverview
);

router.patch(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  validateRequest(updateTenantZodSchema),
  TenantControllers.updateTenant
);

router.patch(
  "/:tenantSlug/subscription",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER]),
  validateRequest(updateSubscriptionZodSchema),
  TenantControllers.updateSubscriptionTier
);

export const TenantRoutes = router;
