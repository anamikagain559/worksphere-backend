import { NextFunction, Request, Response } from "express";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { handleCastError } from "../../helpers/handleCastError";
import { handleDuplicateError } from "../../helpers/handleDuplicateError";
import { handlerValidationError } from "../../helpers/handlerValidationError";
import { handlerZodError } from "../../helpers/handlerZodError";
import { TErrorSources } from "../../interfaces/error.types";

export const globalErrorHandler = (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  err: any,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
) => {
  if (envVars.NODE_ENV === "development") {
    console.error("[GlobalErrorHandler]", err);
  }

  let errorSources: TErrorSources[] = [];
  let statusCode = 500;
  let message = "Something went wrong!";

  if (err.code === 11000) {
    const simplified = handleDuplicateError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
  } else if (err.name === "CastError") {
    const simplified = handleCastError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
  } else if (err.name === "ZodError") {
    const simplified = handlerZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources || [];
  } else if (err.name === "ValidationError") {
    const simplified = handlerValidationError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources || [];
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err instanceof Error) {
    statusCode = 500;
    message = err.message;
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    err: envVars.NODE_ENV === "development" ? err : null,
    stack: envVars.NODE_ENV === "development" ? err.stack : null,
  });
};
