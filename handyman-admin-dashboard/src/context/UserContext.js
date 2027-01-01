import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api";

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [checking, setChecking] = useState(api.hasSession);
  const [error, setError] = useState("");

  const check = useCallback(async () => {
    if (!api.hasSession()) return;
    setChecking(true);
    setError("");
    try {
      setCurrentUser(await api.loadMe());
    } catch (err) {
      if (api.hasSession()) setError(err.message); // still logged in, but the server can't be reached
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    check();
    return api.onSessionEnd(() => setCurrentUser(null));
  }, [check]);

  return (
    <UserContext.Provider value={{ currentUser, setCurrentUser, checking, error, retry: check, logout: api.logout }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
