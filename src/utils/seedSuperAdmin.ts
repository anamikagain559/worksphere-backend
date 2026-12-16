import bcryptjs from "bcryptjs";
import { envVars } from "../config/env";
import { GlobalRole } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";

export const seedSuperAdmin = async () => {
  try {
    const existing = await User.findOne({ email: envVars.SUPER_ADMIN_EMAIL });
    if (existing) return;

    const hashedPassword = await bcryptjs.hash(
      envVars.SUPER_ADMIN_PASSWORD,
      Number(envVars.BCRYPT_SALT_ROUND)
    );

    await User.create({
      name: "WorkSphere Super Admin",
      email: envVars.SUPER_ADMIN_EMAIL,
      password: hashedPassword,
      role: GlobalRole.SUPER_ADMIN,
      jobTitle: "Platform Administrator",
      isVerified: true,
    });

    console.log(`[Seed] Super Admin created (${envVars.SUPER_ADMIN_EMAIL})`);
  } catch (error) {
    console.error("[Seed] Error seeding Super Admin:", error);
  }
};
