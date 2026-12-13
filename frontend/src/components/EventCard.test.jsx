import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventCard from "./EventCard";
import { makeEvent } from "../test/fixtures";

describe("EventCard", () => {
  it("shows the event details", () => {
    render(<EventCard event={makeEvent({ seats_available: 50 })} onBook={() => {}} />);

    expect(screen.getByRole("heading", { name: "Harbour Lights Festival" })).toBeInTheDocument();
    expect(screen.getByText("Marine Arena")).toBeInTheDocument();
    expect(screen.getByText("Concert")).toBeInTheDocument();
    expect(screen.getByText("₹2,400")).toBeInTheDocument();
    expect(screen.getByText("50 seats left")).toBeInTheDocument();
    expect(screen.getByText(/Aug/)).toBeInTheDocument();
  });

  it("lets the user book an available event", async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole("button", { name: /book harbour lights festival/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it("warns when seats are running out but still allows booking", () => {
    render(<EventCard event={makeEvent({ seats_available: 3 })} onBook={() => {}} />);

    expect(screen.getByText("Only 3 left")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /book/i })).toBeEnabled();
  });

  it("disables booking when sold out", async () => {
    const onBook = vi.fn();
    render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={onBook} />);

    const button = screen.getByRole("button", { name: /sold out/i });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onBook).not.toHaveBeenCalled();
  });

  it("disables booking once the event has started", () => {
    render(<EventCard event={makeEvent({ has_started: true })} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });

  it("disables booking when the start time has passed since loading", () => {
    render(<EventCard event={makeEvent({ date_time: "2000-01-01T00:00:00Z" })} onBook={() => {}} />);

    expect(screen.getByRole("button", { name: /started/i })).toBeDisabled();
  });
});
