import { Router } from "express";
import { TenantRole } from "../membership/membership.interface";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { validateRequest } from "../middlewares/validateRequest";
import { ProjectControllers } from "./project.controller";
import {
  createProjectZodSchema,
  updateProjectZodSchema,
} from "./project.validation";

const router = Router();

router.get(
  "/:tenantSlug",
  checkAuth(),
  checkTenant(),
  ProjectControllers.getTenantProjects
);

router.post(
  "/:tenantSlug",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  validateRequest(createProjectZodSchema),
  ProjectControllers.createProject
);

router.get(
  "/:tenantSlug/:projectId",
  checkAuth(),
  checkTenant(),
  ProjectControllers.getProjectById
);

router.patch(
  "/:tenantSlug/:projectId",
  checkAuth(),
  checkTenant([
    TenantRole.WORKSPACE_OWNER,
    TenantRole.WORKSPACE_ADMIN,
    TenantRole.PROJECT_MANAGER,
  ]),
  validateRequest(updateProjectZodSchema),
  ProjectControllers.updateProject
);

router.delete(
  "/:tenantSlug/:projectId",
  checkAuth(),
  checkTenant([TenantRole.WORKSPACE_OWNER, TenantRole.WORKSPACE_ADMIN]),
  ProjectControllers.deleteProject
);

export const ProjectRoutes = router;
