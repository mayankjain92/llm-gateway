import type { ApiResponse } from "@llm-gateway/shared";
import type {
  ErrorRequestHandler,
  Request,
  Response,
  NextFunction,
} from "express";

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  const message = err instanceof Error ? err.message : "Unexpected failure";
  const body: ApiResponse<never> = {
    success: false,
    message,
  };

  return res.status(500).json(body);
};
