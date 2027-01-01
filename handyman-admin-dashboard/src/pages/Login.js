import React, { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { login } from "../api";
import { useUser } from "../context/UserContext";
import "bootstrap/dist/css/bootstrap.min.css";
import "./../styles/Login.css";
import loginImage from "../assets/dashboard-login-img.png";
import HandymanLogo from "../assets/handyman_fakeLogo.png";

function Login() {
  const navigate = useNavigate();
  const { currentUser, setCurrentUser, checking } = useUser();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailValid, setEmailValid] = useState(null);
  const [passwordValid, setPasswordValid] = useState(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailChange = (e) => {
    const value = e.target.value;
    setEmail(value);
    setEmailValid(validateEmail(value));
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    setPasswordValid(Boolean(value));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    const isEmailValid = validateEmail(email);
    setEmailValid(isEmailValid);
    setPasswordValid(Boolean(password));
    if (!isEmailValid || !password) return;
    setIsLoading(true);
    try {
      setCurrentUser(await login(email.trim(), password));
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  };

  if (checking) return null;
  if (currentUser) return <Navigate to="/dashboard" replace />;

  return (
    <div className="login-container">
      <div className="row vh-100">
        <img
          src={loginImage}
          alt="Handyman"
          className="h-100 col-md-6 d-none d-md-flex align-items-center justify-content-center object-fit-cover"
        />

        <div className="col-md-6 d-flex align-items-center justify-content-center">
          <div className="login-box">
            <img
              src={HandymanLogo}
              alt="Handyman Logo"
              width="150"
              className="mx-auto d-block"
            />
            <h3 className="text-left mt-3">Login to Dashboard</h3>
            <p className="text-left text-muted">
              Enter your credentials to access admin dashboard
            </p>

            <form onSubmit={handleLogin} noValidate>
              {error && (
                <div
                  className="alert alert-danger d-flex align-items-center"
                  role="alert"
                  style={{
                    maxWidth: "100%",
                    wordWrap: "break-word",
                    whiteSpace: "normal",
                    overflowWrap: "break-word",
                  }}
                >
                  <i className="bi bi-exclamation-circle-fill me-2"></i>
                  <span>{error}</span>
                </div>
              )}
              <div className="mb-3">
                <label htmlFor="email" className="form-label">
                  Email address
                </label>
                <input
                  type="email"
                  id="email"
                  className={`form-control ${
                    emailValid === null
                      ? ""
                      : emailValid
                      ? "is-valid"
                      : "is-invalid"
                  }`}
                  placeholder="Enter your email"
                  value={email}
                  onChange={handleEmailChange}
                  onBlur={() => setEmailValid(validateEmail(email))}
                  required
                />
                <div className="invalid-feedback">
                  Please enter a valid email address.
                </div>
                <div className="valid-feedback">Looks good!</div>
              </div>

              <div className="mb-3 position-relative">
                <label htmlFor="password" className="form-label">
                  Password
                </label>
                <input
                  type="password"
                  id="password"
                  className={`form-control ${
                    passwordValid === null
                      ? ""
                      : passwordValid
                      ? "is-valid"
                      : "is-invalid"
                  }`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={handlePasswordChange}
                  onBlur={() => setPasswordValid(Boolean(password))}
                  required
                />
                <div className="invalid-feedback">
                  Please enter your password.
                </div>
                <div className="valid-feedback">Looks good!</div>

                <Link
                  to="/forgot-password"
                  className="ms-auto small text-decoration-none"
                >
                  Forgot password?
                </Link>
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100"
                disabled={isLoading}
              >
                {isLoading ? "Logging in..." : "Login"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
