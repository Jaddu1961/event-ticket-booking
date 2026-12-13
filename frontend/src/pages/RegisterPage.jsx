import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { errorMessage, fieldErrors } from "../api/client";
import AuthShell from "../components/AuthShell";
import FormField from "../components/FormField";
import { primaryButton } from "../components/ui";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to="/" replace />;

  const update = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  function validate() {
    const found = {};
    if (!form.username.trim()) found.username = "Choose a username.";
    if (!form.email.trim()) found.email = "Enter your email address.";
    if (!form.password) found.password = "Choose a password.";
    else if (form.password !== form.confirm) found.confirm = "Passwords do not match.";
    return found;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register({ username: form.username.trim(), email: form.email.trim(), password: form.password });
      navigate("/login", { replace: true, state: { registered: true } });
    } catch (error) {
      const fromServer = fieldErrors(error);
      setErrors(fromServer);
      // Only show a general banner when no specific field was blamed.
      if (Object.keys(fromServer).length === 0) setFormError(errorMessage(error));
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes a minute, then you can start booking."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && (
          <p role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
            {formError}
          </p>
        )}
        <FormField
          id="username"
          label="Username"
          autoComplete="username"
          value={form.username}
          onChange={update("username")}
          error={errors.username}
        />
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="Use at least 8 characters, and avoid common passwords."
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        />
        <FormField
          id="confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={update("confirm")}
          error={errors.confirm}
        />
        <button type="submit" disabled={submitting} className={`${primaryButton} w-full`}>
          {submitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
