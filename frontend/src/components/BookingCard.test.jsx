import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import BookingCard from "./BookingCard";
import { makeBooking } from "../test/fixtures";

describe("BookingCard", () => {
  it("shows the booking details", () => {
    render(<BookingCard booking={makeBooking()} onCancel={() => {}} />);

    expect(screen.getByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.getByText("Marine Arena")).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("₹4,800")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText(/booked on/i)).toBeInTheDocument();
  });

  it("uses the singular for one ticket", () => {
    render(<BookingCard booking={makeBooking({ tickets: 1 })} onCancel={() => {}} />);

    expect(screen.getByText("1 ticket")).toBeInTheDocument();
  });

  it("offers Cancel for a cancellable booking", async () => {
    const onCancel = vi.fn();
    const booking = makeBooking();
    render(<BookingCard booking={booking} onCancel={onCancel} />);

    await userEvent.click(screen.getByRole("button", { name: /cancel booking for harbour lights festival/i }));

    expect(onCancel).toHaveBeenCalledWith(booking);
  });

  it("hides Cancel and says why once the event has started", () => {
    render(<BookingCard booking={makeBooking({ can_cancel: false })} onCancel={() => {}} />);

    expect(screen.queryByRole("button", { name: /cancel/i })).not.toBeInTheDocument();
    expect(screen.getByText(/cannot be cancelled after the event starts/i)).toBeInTheDocument();
  });

  it("marks cancelled bookings and has no Cancel button", () => {
    render(<BookingCard booking={makeBooking({ status: "cancelled", can_cancel: false })} onCancel={() => {}} />);

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/cannot be cancelled/i)).not.toBeInTheDocument();
  });
});
