import { AppError } from "./errors";

export function success<T>(data: T, status = 200): Response {
  return Response.json({ data }, { status });
}

export function error(err: AppError | Error): Response {
  if (err instanceof AppError) {
    return Response.json(
      {
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      },
      { status: err.statusCode }
    );
  }

  return Response.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: err.message || "An unexpected error occurred",
      },
    },
    { status: 500 }
  );
}
