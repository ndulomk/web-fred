import { Elysia } from "elysia";
import { Result } from "@/shared/result/types"; 
import { httpLogger } from "@/shared/logger/logger";
import { AppError } from '@/shared/result/errors';
import { matchError } from '@/shared/result/helpers';


function isResult(value: unknown): value is Result<unknown, AppError> {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    ("value" in value || "error" in value)
  );
}

const formatErrorResponse = (error: AppError) => ({
  success: false,
  error: {
    type: error.type,
    message: error.message,
    code: "code" in error ? error.code : undefined,
    details: "errors" in error ? error.errors : undefined, 
    resource: "resource" in error ? error.resource : undefined,
    timestamp: error.timestamp,
  },
});

export const resultMiddleware = () =>
  new Elysia({ name: "result-handler" }).mapResponse(
    ({ response, set, request }) => {
      if (!isResult(response)) return response;

      if (response.success) {
        return response.value;
      }

      const error = response.error;

      if (error.statusCode >= 500) {
        httpLogger.error(
          { 
            error: { ...error, stack: error.stack }, 
            path: request.url, 
            method: request.method 
          },
          `System Failure: ${error.type}`
        );
      } else {
        httpLogger.warn(
          { 
            type: error.type, 
            path: request.url 
          }, 
          `Business Warning: ${error.message}`
        );
      }

      return matchError(error, {
        default: (e) => {
          set.status = e.statusCode;
          return formatErrorResponse(e);
        },
      });
    }
  );