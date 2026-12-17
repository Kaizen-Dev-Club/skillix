import type { Response } from "express";

export function sendSuccess(
  res: Response,
  data: unknown,
  message: string,
  status = 200,
) {
  res.status(status).json({
    success: true,
    message,
    data,
    meta: { timestamp: new Date().toISOString() },
  });
}

export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
) {
  res.status(status).json({
    success: false,
    error: { code, message },
    meta: { timestamp: new Date().toISOString() },
  });
}
