import { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { AuthUserPayload } from "../../interfaces";
import { verifyToken } from "../../utils/jwt";
import { IsActive } from "../user/user.interface";
import { User } from "../user/user.model";

export const checkAuth =
  (...authRoles: string[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;
      const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : authHeader;
      const accessToken = req.cookies?.accessToken || bearerToken;

      if (!accessToken) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "Authentication token required");
      }

      const verifiedToken = verifyToken(
        accessToken,
        envVars.JWT_ACCESS_SECRET
      ) as AuthUserPayload;

      const user = await User.findById(verifiedToken.userId);
      if (!user || user.isDeleted) {
        throw new AppError(StatusCodes.UNAUTHORIZED, "User no longer exists");
      }
      if (user.isActive === IsActive.BLOCKED || user.isActive === IsActive.INACTIVE) {
        throw new AppError(StatusCodes.FORBIDDEN, `User account is ${user.isActive}`);
      }

      if (authRoles.length > 0 && !authRoles.includes(user.role)) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "You are not authorized to access this resource"
        );
      }

      req.user = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        name: user.name,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
