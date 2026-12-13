import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingDialog from "./BookingDialog";
import { makeEvent } from "../test/fixtures";
import { jsonResponse, renderWithProviders } from "../test/helpers";

const booking = {
  id: 31,
  tickets: 2,
  total_price: "4800.00",
  status: "confirmed",
  event: { id: 5, name: "Harbour Lights Festival" },
};

function setup(eventOverrides = {}) {
  const onClose = vi.fn();
  const onBooked = vi.fn();
  renderWithProviders(<BookingDialog event={makeEvent(eventOverrides)} onClose={onClose} onBooked={onBooked} />);
  return { onClose, onBooked };
}

const quantity = () => screen.getByLabelText(/number of tickets/i);

describe("BookingDialog", () => {
  it("opens as a dialog for one ticket with the total price", () => {
    setup();

    expect(screen.getByRole("dialog", { name: /book tickets/i })).toBeInTheDocument();
    expect(screen.getByText("Harbour Lights Festival")).toBeInTheDocument();
    expect(quantity()).toHaveValue(1);
    expect(screen.getByText("₹2,400", { selector: "[data-testid='total']" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book 1 ticket" })).toBeEnabled();
  });

  it("adds and removes tickets with the stepper and updates the total", async () => {
    setup();

    await userEvent.click(screen.getByRole("button", { name: /add one ticket/i }));
    expect(quantity()).toHaveValue(2);
    expect(screen.getByTestId("total")).toHaveTextContent("₹4,800");
    expect(screen.getByRole("button", { name: "Book 2 tickets" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /remove one ticket/i }));
    expect(quantity()).toHaveValue(1);
  });

  it("cannot go below one ticket", () => {
    setup();

    expect(screen.getByRole("button", { name: /remove one ticket/i })).toBeDisabled();
  });

  it("cannot go above the seats available", async () => {
    setup({ seats_available: 2 });

    await userEvent.click(screen.getByRole("button", { name: /add one ticket/i }));

    expect(quantity()).toHaveValue(2);
    expect(screen.getByRole("button", { name: /add one ticket/i })).toBeDisabled();
  });

  it.each([["0"], ["6"], ["2.5"], ["-1"]])("rejects %s tickets and blocks booking", async (value) => {
    setup({ seats_available: 5 });

    await userEvent.clear(quantity());
    await userEvent.type(quantity(), value);

    expect(screen.getByText(/whole number from 1 to 5/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^book/i })).toBeDisabled();
  });

  it("rejects an empty quantity", async () => {
    setup();

    await userEvent.clear(quantity());

    expect(screen.getByText(/whole number from 1 to 5/i)).toBeInTheDocument();
    expect(screen.getByTestId("total")).toHaveTextContent("–");
  });

  it("books the tickets and shows a confirmation", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(booking, 201));
    const { onBooked, onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: /add one ticket/i }));
    await userEvent.click(screen.getByRole("button", { name: "Book 2 tickets" }));

    expect(await screen.findByRole("heading", { name: /you.re booked/i })).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/events/5/book");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ tickets: 2 });
    expect(screen.getByText(/₹4,800/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view my bookings/i })).toHaveAttribute("href", "/bookings");
    expect(onBooked).toHaveBeenCalledWith(booking);

    await userEvent.click(screen.getByRole("button", { name: /done/i }));
    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("shows the server's message when booking fails", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ tickets: ["Only 1 seat(s) available."] }, 400));
    setup();

    await userEvent.click(screen.getByRole("button", { name: "Book 1 ticket" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 1 seat(s) available.");
    expect(screen.getByRole("button", { name: "Book 1 ticket" })).toBeEnabled();
  });

  it("asks the page to refresh its list after a failed booking is dismissed", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ detail: "This event has already started and cannot be booked." }, 400));
    const { onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: "Book 1 ticket" }));
    await screen.findByRole("alert");
    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalledWith(true);
  });

  it("shows progress and blocks double submission", async () => {
    let resolve;
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise((r) => { resolve = r; }));
    setup();

    await userEvent.click(screen.getByRole("button", { name: "Book 1 ticket" }));

    expect(screen.getByRole("button", { name: /booking/i })).toBeDisabled();
    resolve(jsonResponse(booking, 201));
    expect(await screen.findByRole("heading", { name: /you.re booked/i })).toBeInTheDocument();
  });

  it("closes with Escape without refreshing", async () => {
    const { onClose } = setup();

    await userEvent.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledWith(false);
  });

  it("closes with the Cancel button", async () => {
    const { onClose } = setup();

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(onClose).toHaveBeenCalledWith(false);
  });

  it("closes when the backdrop is clicked", async () => {
    const { onClose } = setup();

    await userEvent.click(screen.getByTestId("dialog-backdrop"));

    expect(onClose).toHaveBeenCalledWith(false);
  });

  it("moves focus into the dialog when it opens", () => {
    setup();

    expect(quantity()).toHaveFocus();
  });

  it("keeps Tab focus inside the dialog", async () => {
    setup();
    const book = screen.getByRole("button", { name: "Book 1 ticket" });

    book.focus();
    await userEvent.tab();
    expect(quantity()).toHaveFocus(); // wrapped from last to first

    await userEvent.tab({ shift: true });
    expect(book).toHaveFocus(); // wrapped from first to last
  });

  it("locks page scrolling while open and gives focus back to the opener on close", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();

    const { unmount } = renderWithProviders(
      <BookingDialog event={makeEvent()} onClose={() => {}} onBooked={() => {}} />,
    );
    expect(document.body.style.overflow).toBe("hidden");

    unmount();

    expect(document.body.style.overflow).toBe("");
    expect(opener).toHaveFocus();
    opener.remove();
  });
});
