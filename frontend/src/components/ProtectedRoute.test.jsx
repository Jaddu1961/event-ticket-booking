import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../context/AuthContext";
import ProtectedRoute from "./ProtectedRoute";
import { SESSION_KEY, fakeSession } from "../test/helpers";

function renderAt(route, { adminOnly = false } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route path="/" element={<p>home page</p>} />
          <Route
            path="/secret"
            element={
              <ProtectedRoute adminOnly={adminOnly}>
                <p>secret content</p>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("ProtectedRoute", () => {
  it("sends anonymous visitors to the login page", () => {
    renderAt("/secret");

    expect(screen.getByText("login page")).toBeInTheDocument();
    expect(screen.queryByText("secret content")).not.toBeInTheDocument();
  });

  it("shows the page to a logged-in user", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));

    renderAt("/secret");

    expect(screen.getByText("secret content")).toBeInTheDocument();
  });

  it("keeps regular users out of admin-only pages", () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(fakeSession()));

    renderAt("/secret", { adminOnly: true });

    expect(screen.getByText("home page")).toBeInTheDocument();
    expect(screen.queryByText("secret content")).not.toBeInTheDocument();
  });

  it("lets admins into admin-only pages", () => {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(fakeSession({ user: { id: 9, username: "boss", email: "b@x.com", is_admin: true } })),
    );

    renderAt("/secret", { adminOnly: true });

    expect(screen.getByText("secret content")).toBeInTheDocument();
  });
});
