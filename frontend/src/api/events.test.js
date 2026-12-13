import { describe, it, expect, vi } from "vitest";
import { addSeats, bookTickets, createEvent, deleteEvent, fetchEvents, updateEvent } from "./events";
import { jsonResponse } from "../test/helpers";

describe("fetchEvents", () => {
  it("uses the plain list endpoint when there are no filters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await fetchEvents({});

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events");
  });

  it("uses the search endpoint with the given filters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await fetchEvents({ name: "jazz", category: "sports", min_price: "100" });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/search?name=jazz&category=sports&min_price=100");
  });

  it("ignores blank filters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await fetchEvents({ name: "", venue: "   ", category: "" });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events");
  });

  it("encodes special characters", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    await fetchEvents({ name: "rock & roll" });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/search?name=rock+%26+roll");
  });

  it("returns the list from the server", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([{ id: 1 }]));

    expect(await fetchEvents()).toEqual([{ id: 1 }]);
  });
});

describe("bookTickets", () => {
  it("posts the ticket count to the event's book endpoint", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 9 }, 201));

    const booking = await bookTickets(5, 3);

    expect(booking).toEqual({ id: 9 });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/5/book");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ tickets: 3 });
  });
});

describe("admin event calls", () => {
  const body = { code: "X1", name: "N" };

  it("creates an event", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 1 }, 201));

    await createEvent(body);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(body);
  });

  it("updates an event with PUT", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 3 }));

    await updateEvent(3, body);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/3");
    expect(fetchMock.mock.calls[0][1].method).toBe("PUT");
  });

  it("deletes an event", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: true, status: 204 });

    expect(await deleteEvent(3)).toBeNull();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/3");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });

  it("adds seats", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 3, seats_available: 150 }));

    await addSeats(3, 50);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/3/add-seats");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ seats: 50 });
  });
});
