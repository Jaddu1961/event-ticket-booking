import { describe, it, expect, vi } from "vitest";
import { cancelBooking, fetchMyBookings } from "./bookings";
import { jsonResponse } from "../test/helpers";

describe("bookings api", () => {
  it("loads the logged-in user's bookings", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([{ id: 1 }]));

    expect(await fetchMyBookings()).toEqual([{ id: 1 }]);
    expect(fetchMock.mock.calls[0][0]).toBe("/api/bookings/me");
  });

  it("cancels a booking", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 7, status: "cancelled" }));

    const result = await cancelBooking(7);

    expect(result.status).toBe("cancelled");
    expect(fetchMock.mock.calls[0][0]).toBe("/api/bookings/7/cancel");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
  });
});
