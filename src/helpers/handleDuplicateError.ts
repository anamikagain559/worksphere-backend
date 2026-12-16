import { TGenericErrorResponse } from "../interfaces/error.types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const handleDuplicateError = (err: any): TGenericErrorResponse => {
  const matchedArray = err.message?.match(/"([^"]*)"/);
  return {
    statusCode: 409,
    message: matchedArray
      ? `${matchedArray[1]} already exists!`
      : "Duplicate key error: resource already exists!",
  };
};
