import React, { useEffect, useState } from "react";
import { Alert, Button, Form, Spinner } from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { acceptInvite, checkInvite } from "../api";
import HandymanLogo from "../assets/handyman_fakeLogo.png";
import { useUser } from "../context/UserContext";
import { ROLES } from "../utils/roles";

/** Where the link in an invitation email opens. Its secret is the part of the address after "#". */
export default function AcceptInvite() {
  const navigate = useNavigate();
  const { setCurrentUser } = useUser();
  const token = useLocation().hash.slice(1);
  const [invite, setInvite] = useState(null);
  const [problem, setProblem] = useState(null); // the link itself can't be used
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    setInvite(null);
    setProblem(null);
    checkInvite(token).then((found) => current && setInvite(found), (err) => current && setProblem(err));
    return () => { current = false; };
  }, [token]);

  const submit = async (event) => {
    event.preventDefault();
    if (password !== again) {
      setError("The passwords don't match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      setCurrentUser(await acceptInvite(token, password));
      navigate("/dashboard", { replace: true }); // takes the secret out of the browser's history
    } catch (err) {
      if (err.code === "INVITE_INVALID") setProblem(err);
      else setError(Object.values(err.fields || {})[0] || err.message);
      setBusy(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center vh-100">
      <div style={{ width: 360 }}>
        <img src={HandymanLogo} alt="Handyman Logo" width="150" className="mx-auto d-block mb-4" />
        {!invite && !problem && <Spinner animation="border" role="status" className="d-block mx-auto" />}
        {problem && (
          <>
            <Alert variant="warning">{problem.message}</Alert>
            <Link to="/" className="d-block text-center">Go to login</Link>
          </>
        )}
        {invite && !problem && (
          <>
            <h3 className="mb-3">Welcome, {invite.firstName}</h3>
            <p className="text-muted">
              Choose a password to join the dashboard as <strong>{ROLES[invite.staffRole].label}</strong>.
              You'll log in with {invite.email}.
            </p>
            {error && <Alert variant="danger">{error}</Alert>}
            <Form onSubmit={submit}>
              <input type="hidden" autoComplete="username" value={invite.email} readOnly />
              <Form.Group className="mb-3" controlId="password">
                <Form.Label>Password</Form.Label>
                <Form.Control type="password" autoComplete="new-password" minLength={8} maxLength={128} required
                  value={password} onChange={(event) => setPassword(event.target.value)} />
                <Form.Text>At least 8 characters.</Form.Text>
              </Form.Group>
              <Form.Group className="mb-3" controlId="password-again">
                <Form.Label>Password again</Form.Label>
                <Form.Control type="password" autoComplete="new-password" required value={again}
                  onChange={(event) => setAgain(event.target.value)} />
              </Form.Group>
              <Button type="submit" className="w-100" disabled={busy}>Set password and continue</Button>
            </Form>
          </>
        )}
      </div>
    </div>
  );
}
