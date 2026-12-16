import { Router } from "express";
import { checkAuth } from "../middlewares/checkAuth";
import { validateRequest } from "../middlewares/validateRequest";
import { UserControllers } from "./user.controller";
import { GlobalRole } from "./user.interface";
import { updateUserZodSchema } from "./user.validation";

const router = Router();

router.get("/me", checkAuth(), UserControllers.getMe);
router.patch(
  "/me",
  checkAuth(),
  validateRequest(updateUserZodSchema),
  UserControllers.updateMe
);
router.get(
  "/all-users",
  checkAuth(GlobalRole.SUPER_ADMIN),
  UserControllers.getAllUsers
);

export const UserRoutes = router;
