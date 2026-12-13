import { describe, it, expect, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MyBookingsPage from "./MyBookingsPage";
import { makeBooking } from "../test/fixtures";
import { SESSION_KEY, fakeSession, jsonResponse, renderWithProviders } from "../test/helpers";

const BOOKINGS = [
  makeBooking({ id: 31 }),
  makeBooking({
    id: 30,
    tickets: 1,
    total_price: "900.00",
    status: "cancelled",
    can_cancel: false,
    event: { id: 6, code: "JAZZ01", name: "Midnight Jazz Sessions", venue: "The Blue Room", category: "concert", date_time: "2099-09-01T10:00:00Z" },
  }),
];

function setup(handler) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options = {}) => handler(url, options));
  renderWithProviders(<MyBookingsPage />);
  return fetchMock;
}

const urls = (m) => m.mock.calls.map((c) => c[0]);

describe("MyBookingsPage", () => {
  it("lists the user's bookings", async () => {
    const fetchMock = setup(async () => jsonResponse(BOOKINGS));

    expect(screen.getByText(/loading your bookings/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Midnight Jazz Sessions" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "My bookings" })).toBeInTheDocument();
    expect(screen.getByText("2 bookings")).toBeInTheDocument();
    expect(urls(fetchMock)).toEqual(["/api/bookings/me"]);
  });

  it("uses the singular for one booking", async () => {
    setup(async () => jsonResponse([BOOKINGS[0]]));

    expect(await screen.findByText("1 booking")).toBeInTheDocument();
  });

  it("invites the user to browse events when there are no bookings", async () => {
    setup(async () => jsonResponse([]));

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse events/i })).toHaveAttribute("href", "/");
  });

  it("explains a connection problem and retries", async () => {
    let calls = 0;
    setup(async () => {
      calls += 1;
      if (calls === 1) throw new TypeError("Failed to fetch");
      return jsonResponse(BOOKINGS);
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    await userEvent.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
  });

  it("cancels a booking after confirmation", async () => {
    const fetchMock = setup(async (url, options) => {
      if (options.method === "POST") return jsonResponse({ ...BOOKINGS[0], status: "cancelled", can_cancel: false });
      return jsonResponse(BOOKINGS);
    });
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /cancel booking for harbour lights festival/i }));
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: /yes, cancel booking/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/booking cancelled/i);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(urls(fetchMock)).toContain("/api/bookings/31/cancel");
    expect(screen.getAllByText("Cancelled")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /cancel booking for/i })).not.toBeInTheDocument();
  });

  it("keeps the booking when the user changes their mind", async () => {
    const fetchMock = setup(async () => jsonResponse(BOOKINGS));
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /cancel booking for harbour lights festival/i }));
    await userEvent.click(screen.getByRole("button", { name: /keep booking/i }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });

  it("shows why a cancellation was refused and leaves the booking alone", async () => {
    setup(async (url, options) => {
      if (options.method === "POST") {
        return jsonResponse({ detail: "This event has already started, so the booking cannot be cancelled." }, 400);
      }
      return jsonResponse(BOOKINGS);
    });
    await screen.findByRole("heading", { name: "Harbour Lights Festival" });

    await userEvent.click(screen.getByRole("button", { name: /cancel booking for harbour lights festival/i }));
    await userEvent.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    expect(await within(screen.getByRole("dialog")).findByRole("alert")).toHaveTextContent(/already started/i);
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
  });
});
