export class ApiError extends Error {
  status: number;
  code: string;
  retryAfterSec?: number;
  details?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    options?: { retryAfterSec?: number; details?: Record<string, string> },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryAfterSec = options?.retryAfterSec;
    this.details = options?.details;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
