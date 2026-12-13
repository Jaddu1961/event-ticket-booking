import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import LoginPage from "./LoginPage";
import { SESSION_KEY, jsonResponse, renderWithProviders } from "../test/helpers";

function renderLogin(route = "/login") {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>events home</p>} />
      <Route path="/register" element={<p>register page</p>} />
    </Routes>,
    { route },
  );
}

const loginResponse = {
  access: "tok",
  refresh: "ref",
  user: { id: 1, username: "alice", email: "alice@example.com", is_admin: false },
};

describe("LoginPage", () => {
  it("shows username and password fields and a sign in button", () => {
    renderLogin();

    expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("links to the registration page", async () => {
    renderLogin();

    await userEvent.click(screen.getByRole("link", { name: /create an account/i }));

    expect(screen.getByText("register page")).toBeInTheDocument();
  });

  it("asks for both fields before calling the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderLogin();

    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText(/enter your username/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your password/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("signs in and goes to the events page", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(loginResponse));
    renderLogin();

    await userEvent.type(screen.getByLabelText(/username/i), "alice");
    await userEvent.type(screen.getByLabelText(/password/i), "Str0ng!Pass123");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("events home")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/login");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ username: "alice", password: "Str0ng!Pass123" });
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)).access).toBe("tok");
  });

  it("shows the server's message when the credentials are wrong", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ detail: "No active account found with the given credentials" }, 401),
    );
    renderLogin();

    await userEvent.type(screen.getByLabelText(/username/i), "alice");
    await userEvent.type(screen.getByLabelText(/password/i), "wrong");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/no active account/i);
    expect(screen.queryByText("events home")).not.toBeInTheDocument();
  });

  it("disables the button while signing in", async () => {
    let resolve;
    vi.spyOn(globalThis, "fetch").mockReturnValue(new Promise((r) => { resolve = r; }));
    renderLogin();

    await userEvent.type(screen.getByLabelText(/username/i), "alice");
    await userEvent.type(screen.getByLabelText(/password/i), "pw");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByRole("button", { name: /signing in/i })).toBeDisabled();
    resolve(jsonResponse(loginResponse));
    expect(await screen.findByText("events home")).toBeInTheDocument();
  });

  it("returns the user to the page they were trying to open", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse(loginResponse));
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/bookings" element={<p>my bookings page</p>} />
      </Routes>,
      { route: { pathname: "/login", state: { from: "/bookings" } } },
    );

    await userEvent.type(screen.getByLabelText(/username/i), "alice");
    await userEvent.type(screen.getByLabelText(/password/i), "pw");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("my bookings page")).toBeInTheDocument();
  });
});
