import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import AppError from "../../errorHelpers/AppError";
import { TenantRole, TENANT_ROLE_HIERARCHY } from "../membership/membership.interface";
import { Membership } from "../membership/membership.model";
import { Tenant } from "../tenant/tenant.model";

/**
 * Resolves tenant context from :tenantId / :tenantSlug param or X-Tenant-Id / X-Tenant-Slug header,
 * verifies active membership, enforces tenant isolation, and checks RBAC role permissions
 * including optional project-level role overrides.
 */
export const checkTenant =
  (allowedRoles: TenantRole[] = []) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user?.userId) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Authentication required");
      }

      const rawTenantRef = String(
        (req.headers["x-tenant-id"] as string) ||
          (req.headers["x-tenant-slug"] as string) ||
          req.params.tenantId ||
          req.params.tenantSlug ||
          (req.query.tenantId as string) ||
          ""
      );

      if (!rawTenantRef) {
        throw new AppError(
          StatusCodes.BAD_REQUEST,
          "Tenant context is required (provide X-Tenant-Id, X-Tenant-Slug, or tenant route parameter)"
        );
      }

      const tenant = mongoose.Types.ObjectId.isValid(rawTenantRef)
        ? await Tenant.findById(rawTenantRef)
        : await Tenant.findOne({ slug: rawTenantRef.toLowerCase() });

      if (!tenant || !tenant.isActive) {
        throw new AppError(StatusCodes.NOT_FOUND, "Workspace not found or inactive");
      }

      const membership = await Membership.findOne({
        tenantId: tenant._id,
        userId: req.user.userId,
        status: "ACTIVE",
      });

      if (!membership) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "Access denied: you do not belong to this workspace"
        );
      }

      // Compute effective role (checking project-level override if projectId is in params/body)
      let effectiveRole = membership.role;
      const targetProjectId = req.params.projectId || req.body?.projectId;
      if (targetProjectId && membership.projectOverrides?.length) {
        const override = membership.projectOverrides.find(
          (ov) => ov.projectId.toString() === targetProjectId.toString()
        );
        if (override) {
          effectiveRole = override.role;
        }
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(effectiveRole)) {
        // Also allow if effectiveRole is strictly higher than the minimum allowed role?
        // No: explicit list is safer for RBAC, e.g. [OWNER, ADMIN].
        throw new AppError(
          StatusCodes.FORBIDDEN,
          `Insufficient workspace permissions. Required: ${allowedRoles.join(", ")}`
        );
      }

      req.tenant = {
        tenantId: tenant._id.toString(),
        tenantSlug: tenant.slug,
        tenantRole: effectiveRole,
        membershipId: membership._id.toString(),
        projectOverrides: membership.projectOverrides.map((ov) => ({
          projectId: ov.projectId.toString(),
          role: ov.role,
        })),
      };

      next();
    } catch (error) {
      next(error);
    }
  };

export const hasMinTenantRole = (
  currentRole: TenantRole,
  minRole: TenantRole
): boolean => {
  return TENANT_ROLE_HIERARCHY[currentRole] >= TENANT_ROLE_HIERARCHY[minRole];
};
