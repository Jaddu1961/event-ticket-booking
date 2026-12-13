import { describe, it, expect, vi } from "vitest";
import { apiRequest, ApiError, fieldErrors, errorMessage } from "./client";
import { jsonResponse } from "../test/helpers";

describe("apiRequest", () => {
  it("sends JSON and parses the response", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ ok: true }, 201));

    const data = await apiRequest("/api/things", { method: "POST", body: { a: 1 } });

    expect(data).toEqual({ ok: true });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/things");
    expect(options.method).toBe("POST");
    expect(options.body).toBe(JSON.stringify({ a: 1 }));
    expect(options.headers["Content-Type"]).toBe("application/json");
  });

  it("adds the bearer token when the user is logged in", async () => {
    localStorage.setItem("doorlist.session", JSON.stringify({ access: "tok123" }));
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await apiRequest("/api/events");

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer tok123");
  });

  it("sends no Authorization header when logged out", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await apiRequest("/api/events");

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it("returns null for an empty 204 response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, status: 204, json: async () => { throw new Error("no body"); } });

    expect(await apiRequest("/api/events/1", { method: "DELETE" })).toBeNull();
  });

  it("throws an ApiError carrying the status and server data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ username: ["Taken."] }, 400));

    await expect(apiRequest("/api/auth/register", { method: "POST", body: {} })).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      data: { username: ["Taken."] },
    });
  });

  it("clears the stored session and notifies the app on 401 for a logged-in user", async () => {
    localStorage.setItem("doorlist.session", JSON.stringify({ access: "expired" }));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ detail: "Token expired" }, 401));
    const onExpired = vi.fn();
    window.addEventListener("doorlist:session-expired", onExpired);

    await expect(apiRequest("/api/events")).rejects.toBeInstanceOf(ApiError);

    expect(localStorage.getItem("doorlist.session")).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
    window.removeEventListener("doorlist:session-expired", onExpired);
  });

  it("does not announce an expired session when a logged-out login attempt fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ detail: "Bad credentials" }, 401));
    const onExpired = vi.fn();
    window.addEventListener("doorlist:session-expired", onExpired);

    await expect(apiRequest("/api/auth/login", { method: "POST", body: {} })).rejects.toBeInstanceOf(ApiError);

    expect(onExpired).not.toHaveBeenCalled();
    window.removeEventListener("doorlist:session-expired", onExpired);
  });

  it("still throws an ApiError when an error response is not JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => {
        throw new SyntaxError("Unexpected token <");
      },
    });

    await expect(apiRequest("/api/events")).rejects.toMatchObject({ status: 500, data: null });
  });

  it("throws a friendly ApiError when the server cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(apiRequest("/api/events")).rejects.toMatchObject({
      status: 0,
      message: expect.stringMatching(/could not reach the server/i),
    });
  });
});

describe("error helpers", () => {
  it("fieldErrors turns DRF arrays into one string per field", () => {
    const error = new ApiError(400, { email: ["Invalid.", "Taken."], username: ["Required."] });

    expect(fieldErrors(error)).toEqual({ email: "Invalid. Taken.", username: "Required." });
  });

  it("fieldErrors is empty for non-field errors", () => {
    expect(fieldErrors(new ApiError(401, { detail: "Nope" }))).toEqual({});
    expect(fieldErrors(new Error("x"))).toEqual({});
  });

  it("errorMessage prefers the server's detail text", () => {
    expect(errorMessage(new ApiError(401, { detail: "Wrong password" }))).toBe("Wrong password");
  });

  it("errorMessage joins field errors when there is no detail", () => {
    const error = new ApiError(400, { tickets: ["Only 2 seat(s) available."], min_price: ["Too high."] });

    expect(errorMessage(error)).toBe("Only 2 seat(s) available. Too high.");
  });

  it("errorMessage falls back to a generic message", () => {
    expect(errorMessage(new ApiError(500, null))).toMatch(/something went wrong/i);
    expect(errorMessage(new Error("boom"))).toMatch(/something went wrong/i);
  });
});
