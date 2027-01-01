import React, { useState } from "react";
import { Alert, Button, Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { resetPassword, sendPasswordCode } from "../api";
import HandymanLogo from "../assets/handyman_fakeLogo.png";
import { useUser } from "../context/UserContext";

function ForgotPassword() {
  const navigate = useNavigate();
  const { setCurrentUser } = useUser();
  const [email, setEmail] = useState("");
  const [codeId, setCodeId] = useState(null);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (!codeId) {
        setCodeId((await sendPasswordCode(email.trim())).codeId);
      } else {
        setCurrentUser(await resetPassword(codeId, code.trim(), password));
        navigate("/dashboard");
      }
    } catch (err) {
      setError(Object.values(err.fields || {})[0] || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center vh-100">
      <div style={{ width: 360 }}>
        <img src={HandymanLogo} alt="Handyman Logo" width="150" className="mx-auto d-block mb-4" />
        <h3 className="mb-3">Reset your password</h3>
        <p className="text-muted">
          {codeId
            ? `If ${email} has an account, we've emailed it a code. It works for 10 minutes.`
            : "We'll email you a code. New here? Use the link in your invitation email instead."}
        </p>
        {error && <Alert variant="danger">{error}</Alert>}
        <Form onSubmit={submit}>
          {!codeId ? (
            <Form.Group className="mb-3" controlId="email">
              <Form.Label>Email address</Form.Label>
              <Form.Control type="email" autoComplete="email" required value={email}
                onChange={(e) => setEmail(e.target.value)} />
            </Form.Group>
          ) : (
            <>
              <Form.Group className="mb-3" controlId="code">
                <Form.Label>Code</Form.Label>
                <Form.Control inputMode="numeric" autoComplete="one-time-code" required value={code}
                  onChange={(e) => setCode(e.target.value)} />
              </Form.Group>
              <Form.Group className="mb-3" controlId="new-password">
                <Form.Label>New password</Form.Label>
                <Form.Control type="password" autoComplete="new-password" minLength={8} required value={password}
                  onChange={(e) => setPassword(e.target.value)} />
                <Form.Text>At least 8 characters.</Form.Text>
              </Form.Group>
            </>
          )}
          <Button type="submit" className="w-100" disabled={busy}>
            {codeId ? "Save and log in" : "Email me a code"}
          </Button>
        </Form>
        {codeId && (
          <Button variant="link" className="w-100 mt-2" onClick={() => { setCodeId(null); setError(""); }}>
            Use a different email or get a new code
          </Button>
        )}
        <Link to="/" className="d-block text-center mt-2">Back to login</Link>
      </div>
    </div>
  );
}

export default ForgotPassword;
