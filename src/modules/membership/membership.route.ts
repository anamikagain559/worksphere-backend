import { Router } from "express";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { MembershipControllers } from "./membership.controller";
import { TenantRole } from "./membership.interface";
import {
  inviteMemberZodSchema,
  updateMemberRoleZodSchema,
} from "./membership.validation";

const router = Router();

router.get("/:tenantSlug", checkAuth(), checkTenant(), MembershipControllers.getTenantMembers);

router.post(
  "/:tenantSlug/invite",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  validateRequest(inviteMemberZodSchema),
  MembershipControllers.inviteMember
);

router.patch(
  "/:tenantSlug/:membershipId",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  validateRequest(updateMemberRoleZodSchema),
  MembershipControllers.updateMember
);

router.delete(
  "/:tenantSlug/:membershipId",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  MembershipControllers.removeMember
);

export const MembershipRoutes = router;
