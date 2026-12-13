import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import RegisterPage from "./RegisterPage";
import { jsonResponse, renderWithProviders } from "../test/helpers";

function renderRegister() {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<p>login page</p>} />
    </Routes>,
    { route: "/register" },
  );
}

async function fillForm({ username = "alice", email = "alice@example.com", password = "Str0ng!Pass123", confirm = password } = {}) {
  await userEvent.type(screen.getByLabelText(/^username/i), username);
  await userEvent.type(screen.getByLabelText(/email/i), email);
  await userEvent.type(screen.getByLabelText(/^password/i), password);
  await userEvent.type(screen.getByLabelText(/confirm password/i), confirm);
}

describe("RegisterPage", () => {
  it("shows all the fields", () => {
    renderRegister();

    expect(screen.getByLabelText(/^username/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /create account/i })).toBeInTheDocument();
  });

  it("requires every field before calling the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderRegister();

    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByText(/choose a username/i)).toBeInTheDocument();
    expect(screen.getByText(/enter your email/i)).toBeInTheDocument();
    expect(screen.getByText(/choose a password/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("catches mismatched passwords before calling the API", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderRegister();

    await fillForm({ password: "Str0ng!Pass123", confirm: "different" });
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates the account and sends the user to sign in", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ id: 1, username: "alice" }, 201));
    renderRegister();

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/register");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      username: "alice",
      email: "alice@example.com",
      password: "Str0ng!Pass123",
    });
  });

  it("shows server validation errors next to the right fields", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResponse({ username: ["A user with that username already exists."], password: ["This password is too common."] }, 400),
    );
    renderRegister();

    await fillForm({ password: "password" });
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/username already exists/i)).toBeInTheDocument();
    expect(screen.getByText(/too common/i)).toBeInTheDocument();
    expect(screen.queryByText("login page")).not.toBeInTheDocument();
  });

  it("shows a general message when the server cannot be reached", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("Failed to fetch"));
    renderRegister();

    await fillForm();
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
  });
});
