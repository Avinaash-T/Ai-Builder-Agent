import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContextObject";
import {
  fetchCustomerProfile,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  updateCustomerProfile,
} from "../services/authService";

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const data = await fetchCustomerProfile();
      setCustomer(data.customer || null);
      return data.customer || null;
    } catch {
      setCustomer(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const data = await fetchCustomerProfile();
        if (active) {
          setCustomer(data.customer || null);
        }
      } catch {
        if (active) {
          setCustomer(null);
        }
      } finally {
        if (active) {
          setAuthLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      active = false;
    };
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerCustomer(payload);
    setCustomer(data.customer || null);
    return data;
  }, []);

  const login = useCallback(async (payload) => {
    const data = await loginCustomer(payload);
    setCustomer(data.customer || null);
    return data;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await updateCustomerProfile(payload);
    setCustomer(data.customer || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutCustomer();
    } catch {
      // Clear local session state even if the cookie already expired
    } finally {
      setCustomer(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customer,
        authLoading,
        register,
        login,
        updateProfile,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
