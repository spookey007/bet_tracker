import { ApiError } from "./api-error";
import { ErrorCode } from "./error-codes";

export async function readJsonBody(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(ErrorCode.INVALID_JSON, "Request body must be valid JSON.");
  }
}
