import { JwtPayload } from "jsonwebtoken";
import { TenantRole } from "../modules/membership/membership.interface";

export interface AuthUserPayload extends JwtPayload {
  userId: string;
  email: string;
  role: string;
  name?: string;
}

export interface TenantContext {
  tenantId: string;
  tenantSlug: string;
  tenantRole: TenantRole;
  membershipId: string;
  projectOverrides?: Array<{
    projectId: string;
    role: TenantRole;
  }>;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload;
      tenant?: TenantContext;
    }
  }
}
