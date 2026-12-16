import { ZodError } from "zod";
import { TErrorSources, TGenericErrorResponse } from "../interfaces/error.types";

export const handlerZodError = (err: ZodError): TGenericErrorResponse => {
  const errorSources: TErrorSources[] = err.issues.map((issue) => ({
    path: issue.path[issue.path.length - 1]?.toString() || "",
    message: issue.message,
  }));

  return {
    statusCode: 400,
    message: "Zod Validation Error",
    errorSources,
  };
};
