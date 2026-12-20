import { FormEvent, useState } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import { ApiError } from "../api/client";
import { defaultRouteForUser } from "../auth/access";
import { useAuth } from "../auth/AuthContext";
import { usePhoneLayout } from "../lib/usePhoneLayout";
import { AuthCard } from "../components/AuthCard";

export function LoginPage() {
  const { login } = useAuth();
  const phone = usePhoneLayout({ sideways: true });
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const user = await login({ username, password });
      const redirectTo =
        (location.state as { from?: string } | null)?.from ??
        defaultRouteForUser(user, phone);
      navigate(redirectTo, { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setError(err.message || "Could not log in.");
      } else {
        setError("Could not log in.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthCard
      title="Log in"
      switchPrompt="No account?"
      switchTo="/sign-up"
      switchLabel="Register"
    >
      <form className="auth-form paper-form" onSubmit={(event) => void handleSubmit(event)}>
        {error ? <p className="form-error">{error}</p> : null}
        <label>
          Username
          <input
            autoComplete="username"
            className="paper-field"
            name="username"
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="current-password"
            className="paper-field"
            name="password"
            required
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <button className="paper-btn" disabled={submitting} type="submit">
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
    </AuthCard>
  );
}
