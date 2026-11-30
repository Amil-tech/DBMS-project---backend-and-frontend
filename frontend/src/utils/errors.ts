import { ApiErrorPayload } from "../types/common";

export class ApiError extends Error {
  status: number;
  code: string;
  constraint?: string | null;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code = "API_ERROR",
    constraint?: string | null,
    details?: unknown
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.constraint = constraint;
    this.details = details;
  }
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.constraint ? `${err.message} [${err.constraint}]` : err.message;
  }
  if (err instanceof Error) return err.message;
  return "An unexpected error occurred.";
}

export function parseApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === "object") {
    const payload = body as ApiErrorPayload;
    if (payload.error?.message) {
      return new ApiError(
        payload.error.message,
        status,
        payload.error.code || "API_ERROR",
        payload.error.constraint,
        payload.error.details
      );
    }
    if (payload.detail) {
      return new ApiError(String(payload.detail), status);
    }
  }
  return new ApiError(`Request failed with status ${status}`, status);
}
