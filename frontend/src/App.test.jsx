import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import { SESSION_KEY, fakeSession, jsonResponse } from "./test/helpers";

const renderApp = (route) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>,
  );

describe("App routing", () => {
  it("redirects visitors from the home page to sign in", () => {
    renderApp("/");

    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
  });

  it("shows the events page to signed-in users", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    renderApp("/");

    expect(await screen.findByRole("heading", { name: /what.s on/i })).toBeInTheDocument();
  });

  it("sends signed-in users away from the login page", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    renderApp("/login");

    expect(await screen.findByRole("heading", { name: /what.s on/i })).toBeInTheDocument();
  });

  it("renders the registration page", () => {
    renderApp("/register");

    expect(screen.getByRole("heading", { name: /create your account/i })).toBeInTheDocument();
  });

  it("renders a not-found page for unknown addresses", () => {
    renderApp("/nope/nothing");

    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
  });

  it("shows the My bookings page", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    renderApp("/bookings");

    expect(await screen.findByRole("heading", { name: /my bookings/i })).toBeInTheDocument();
  });

  it("keeps regular users out of the admin area", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    renderApp("/admin/events");

    expect(await screen.findByRole("heading", { name: /what.s on/i })).toBeInTheDocument();
  });

  it("lets admins open the admin area", async () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(fakeSession({ user: { id: 2, username: "boss", email: "b@x.com", is_admin: true } })),
    );
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse([]));

    renderApp("/admin/events");

    expect(await screen.findByRole("heading", { name: /manage events/i })).toBeInTheDocument();
  });
});
