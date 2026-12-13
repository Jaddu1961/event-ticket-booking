/** Small fetch wrapper: base URL, JSON, bearer token and uniform errors. */
import { SESSION_EXPIRED_EVENT, clearSession, readSession } from "./session";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

const GENERIC_MESSAGE = "Something went wrong. Please try again.";
const NETWORK_MESSAGE = "Could not reach the server. Check your connection and try again.";

export class ApiError extends Error {
  /**
   * @param {number} status HTTP status, or 0 when the server could not be reached
   * @param {unknown} data  parsed JSON body of the error response, if any
   */
  constructor(status, data = null, message = GENERIC_MESSAGE) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/**
 * Call the Django API.
 * Resolves with parsed JSON (or null for empty responses); rejects with ApiError.
 */
export async function apiRequest(path, { method = "GET", body } = {}) {
  const session = readSession();
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (session?.access) headers.Authorization = `Bearer ${session.access}`;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, null, NETWORK_MESSAGE);
  }

  if (response.status === 204) return null;

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // A 401 for a logged-in user means the token expired or was revoked.
    if (response.status === 401 && session?.access) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    throw new ApiError(response.status, data);
  }
  return data;
}

/** Map DRF validation errors ({field: ["msg"]}) to {field: "msg"} for forms. */
export function fieldErrors(error) {
  if (!(error instanceof ApiError) || !error.data || typeof error.data !== "object") return {};
  const result = {};
  for (const [field, value] of Object.entries(error.data)) {
    if (field === "detail") continue;
    result[field] = Array.isArray(value) ? value.join(" ") : String(value);
  }
  return result;
}

/** A single human-readable message for any error. */
export function errorMessage(error) {
  if (error instanceof ApiError) {
    if (typeof error.data?.detail === "string") return error.data.detail;
    if (error.status === 0) return error.message;
    const fromFields = Object.values(fieldErrors(error)).join(" ");
    if (fromFields) return fromFields;
  }
  return GENERIC_MESSAGE;
}
