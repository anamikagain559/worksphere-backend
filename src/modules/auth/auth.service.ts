import bcryptjs from "bcryptjs";
import { StatusCodes } from "http-status-codes";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  createNewAccessTokenWithRefreshToken,
  createUserTokens,
} from "../../utils/userTokens";
import { TenantServices } from "../tenant/tenant.service";
import { IsActive } from "../user/user.interface";
import { User } from "../user/user.model";
import { UserServices } from "../user/user.service";

const register = async (payload: {
  name: string;
  email: string;
  password: string;
  jobTitle?: string;
  timezone?: string;
  workspaceName?: string;
}) => {
  const user = await UserServices.createUser({
    name: payload.name,
    email: payload.email,
    password: payload.password,
    jobTitle: payload.jobTitle,
    timezone: payload.timezone,
  });

  const defaultWorkspace = await TenantServices.createTenant(
    {
      userId: user._id!.toString(),
      name: user.name,
      email: user.email,
    },
    {
      name: payload.workspaceName || `${user.name.split(" ")[0]}'s Workspace`,
      timezone: payload.timezone || "UTC",
    }
  );

  const tokens = createUserTokens(user);
  return {
    user,
    defaultWorkspace,
    ...tokens,
  };
};

const credentialsLogin = async (payload: { email: string; password: string }) => {
  const user = await User.findOne({
    email: payload.email.toLowerCase(),
    isDeleted: false,
  }).select("+password");

  if (!user) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }
  if (user.isActive !== IsActive.ACTIVE) {
    throw new AppError(StatusCodes.FORBIDDEN, `Account is ${user.isActive}`);
  }

  const isPasswordMatched = await bcryptjs.compare(payload.password, user.password);
  if (!isPasswordMatched) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Invalid email or password");
  }

  user.lastActiveAt = new Date();
  await user.save();

  const tokens = createUserTokens(user);
  const workspaces = await TenantServices.getMyTenants(user._id.toString());

  const userObj = user.toObject();
  delete (userObj as { password?: string }).password;

  return {
    user: userObj,
    workspaces,
    ...tokens,
  };
};

const getNewAccessToken = async (refreshToken: string) => {
  const accessToken = await createNewAccessTokenWithRefreshToken(refreshToken);
  return { accessToken };
};

const changePassword = async (
  userId: string,
  payload: { oldPassword: string; newPassword: string }
) => {
  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, "User not found");
  }

  const isMatch = await bcryptjs.compare(payload.oldPassword, user.password);
  if (!isMatch) {
    throw new AppError(StatusCodes.UNAUTHORIZED, "Current password is incorrect");
  }

  user.password = await bcryptjs.hash(
    payload.newPassword,
    Number(envVars.BCRYPT_SALT_ROUND)
  );
  await user.save();

  return { changed: true };
};

export const AuthServices = {
  register,
  credentialsLogin,
  getNewAccessToken,
  changePassword,
};
