import { Router } from "express";
import { checkAuth } from "../middlewares/checkAuth";
import { validateRequest } from "../middlewares/validateRequest";
import { createUserZodSchema } from "../user/user.validation";
import { AuthControllers } from "./auth.controller";
import { changePasswordZodSchema, loginZodSchema } from "./auth.validation";

const router = Router();

router.post(
  "/register",
  validateRequest(createUserZodSchema),
  AuthControllers.register
);
router.post(
  "/login",
  validateRequest(loginZodSchema),
  AuthControllers.credentialsLogin
);
router.post("/refresh-token", AuthControllers.getNewAccessToken);
router.post("/logout", AuthControllers.logout);
router.post(
  "/change-password",
  checkAuth(),
  validateRequest(changePasswordZodSchema),
  AuthControllers.changePassword
);

export const AuthRoutes = router;
