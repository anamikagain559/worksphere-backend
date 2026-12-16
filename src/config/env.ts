import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
  PORT: string;
  DB_URL: string;
  NODE_ENV: "development" | "production" | "test";
  FRONTEND_URL: string;
  BCRYPT_SALT_ROUND: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES: string;
  SUPER_ADMIN_EMAIL: string;
  SUPER_ADMIN_PASSWORD: string;
  SMTP_HOST: string;
  SMTP_PORT: string;
  SMTP_USER: string;
  SMTP_PASS: string;
  SMTP_FROM: string;
}

const loadEnvVariables = (): EnvConfig => {
  return {
    PORT: process.env.PORT || "5000",
    DB_URL: process.env.DB_URL || "mongodb://127.0.0.1:27017/worksphere",
    NODE_ENV: (process.env.NODE_ENV as EnvConfig["NODE_ENV"]) || "development",
    FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
    BCRYPT_SALT_ROUND: process.env.BCRYPT_SALT_ROUND || "10",
    JWT_ACCESS_SECRET:
      process.env.JWT_ACCESS_SECRET || "worksphere_access_secret_dev",
    JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || "1d",
    JWT_REFRESH_SECRET:
      process.env.JWT_REFRESH_SECRET || "worksphere_refresh_secret_dev",
    JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || "30d",
    SUPER_ADMIN_EMAIL:
      process.env.SUPER_ADMIN_EMAIL || "superadmin@worksphere.app",
    SUPER_ADMIN_PASSWORD:
      process.env.SUPER_ADMIN_PASSWORD || "SuperAdmin@123",
    SMTP_HOST: process.env.SMTP_HOST || "",
    SMTP_PORT: process.env.SMTP_PORT || "587",
    SMTP_USER: process.env.SMTP_USER || "",
    SMTP_PASS: process.env.SMTP_PASS || "",
    SMTP_FROM: process.env.SMTP_FROM || "noreply@worksphere.app",
  };
};

export const envVars = loadEnvVariables();
