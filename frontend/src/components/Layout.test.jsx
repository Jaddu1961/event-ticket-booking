import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import Layout from "./Layout";
import { SESSION_KEY, fakeSession, renderWithProviders } from "../test/helpers";

function renderLayout() {
  return renderWithProviders(
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<p>page body</p>} />
        <Route path="/login" element={<p>login page</p>} />
      </Route>
    </Routes>,
  );
}

describe("Layout", () => {
  it("shows sign in and sign up links to visitors", () => {
    renderLayout();

    expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign up/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /sign out/i })).not.toBeInTheDocument();
    expect(screen.getByText("page body")).toBeInTheDocument();
  });

  it("shows the user's name and navigation once signed in", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));

    renderLayout();

    expect(screen.getByText("alice")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /manage events/i })).not.toBeInTheDocument();
  });

  it("shows admin navigation to admins", () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(fakeSession({ user: { id: 2, username: "boss", email: "b@x.com", is_admin: true } })),
    );

    renderLayout();

    expect(screen.getByRole("link", { name: /manage events/i })).toBeInTheDocument();
  });

  it("signs the user out", async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));
    renderLayout();

    await userEvent.click(screen.getByRole("button", { name: /sign out/i }));

    expect(screen.getByRole("link", { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });
});
