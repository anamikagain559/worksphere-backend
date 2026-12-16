import { Router } from "express";
import { checkAuth } from "../middlewares/checkAuth";
import { checkTenant } from "../middlewares/checkTenant";
import { AnalyticsControllers } from "./analytics.controller";

const router = Router();

router.get(
  "/:tenantSlug",
  checkAuth(),
  checkTenant(),
  AnalyticsControllers.getExecutiveAnalytics
);

export const AnalyticsRoutes = router;
