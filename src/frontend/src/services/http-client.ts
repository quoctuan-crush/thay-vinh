import type { Failure } from "../../../shared/contracts";

export class ApiError extends Error {
  constructor(public detail: Failure) {
    super(detail.message);
  }
}
export async function request(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok)
    throw new ApiError(
      await r
        .json()
        .catch(() => ({ message: "Không nhận được phản hồi hợp lệ." })),
    );
  return r;
}
export async function json<T>(
  path: string,
  data?: unknown,
  method?: string,
): Promise<T> {
  return (await request(path, data, method)).json();
}
