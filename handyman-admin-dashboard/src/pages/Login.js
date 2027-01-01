import React, { useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { login } from "../api";
import AuthLayout from "../components/AuthLayout";
import { useUser } from "../context/UserContext";

export default function Login() {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser, checking } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      setCurrentUser(await login(email.trim(), password));
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (checking) return null;
  if (currentUser) return <Navigate to="/dashboard" replace />;

  return (
    <AuthLayout title="Log in">
      <p className="text-muted mb-4">This dashboard is for the team. Customers and handymen use the app.</p>
      {error && <Alert variant="danger">{error}</Alert>}
      <Form onSubmit={submit}>
        <Form.Group className="mb-3" controlId="email">
          <Form.Label>Email address</Form.Label>
          <Form.Control type="email" autoComplete="username" required value={email}
            onChange={(event) => setEmail(event.target.value)} />
        </Form.Group>
        <Form.Group className="mb-2" controlId="password">
          <Form.Label>Password</Form.Label>
          <Form.Control type="password" autoComplete="current-password" required value={password}
            onChange={(event) => setPassword(event.target.value)} />
        </Form.Group>
        <Link to="/forgot-password" className="d-inline-block mb-4">Forgot password?</Link>
        <Button type="submit" className="w-100" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
      </Form>
    </AuthLayout>
  );
}
