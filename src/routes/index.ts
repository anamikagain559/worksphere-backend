import { Router } from "express";
import { AnalyticsRoutes } from "../modules/analytics/analytics.route";
import { AuditLogRoutes } from "../modules/auditLog/auditLog.route";
import { AuthRoutes } from "../modules/auth/auth.route";
import { GuestPortalRoutes } from "../modules/guestPortal/guestPortal.route";
import { MembershipRoutes } from "../modules/membership/membership.route";
import { NotificationRoutes } from "../modules/notification/notification.route";
import { ProjectRoutes } from "../modules/project/project.route";
import { SprintRoutes } from "../modules/sprint/sprint.route";
import { TaskRoutes } from "../modules/task/task.route";
import { TenantRoutes } from "../modules/tenant/tenant.route";
import { TimeLogRoutes } from "../modules/timeLog/timeLog.route";
import { UserRoutes } from "../modules/user/user.route";

export const router = Router();

const moduleRoutes = [
  { path: "/auth", route: AuthRoutes },
  { path: "/users", route: UserRoutes },
  { path: "/tenants", route: TenantRoutes },
  { path: "/memberships", route: MembershipRoutes },
  { path: "/projects", route: ProjectRoutes },
  { path: "/sprints", route: SprintRoutes },
  { path: "/tasks", route: TaskRoutes },
  { path: "/time-logs", route: TimeLogRoutes },
  { path: "/analytics", route: AnalyticsRoutes },
  { path: "/audit-logs", route: AuditLogRoutes },
  { path: "/guest-portals", route: GuestPortalRoutes },
  { path: "/notifications", route: NotificationRoutes },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});
