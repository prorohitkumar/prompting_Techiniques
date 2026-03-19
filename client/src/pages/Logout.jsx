import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { getAccessToken } from '../services/api';

const Logout = () => {
  const { setIsLoggedIn } = useAuth();
  const baseUrl = window.location.origin;

  useEffect(() => {
    // Fetch base URL config from backend first
    const fetchConfigAndLogout = async () => {
      try {

        // Now proceed to logout
        const token = getAccessToken();

        if (!token) {
          setIsLoggedIn(false);
          return;
        }

        // Call logout API to get Keycloak logout URL
        const response = await axios.post(
          `${baseUrl}/oauth/v1/logout`,
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const logoutUrl = response.data.logoutUrl;

        if (!logoutUrl) {
          throw new Error("Logout URL not returned from backend");
        }

        // Clear client storage & auth state before redirect
        localStorage.clear();
        sessionStorage.clear();
        setIsLoggedIn(false);

        // Redirect user to Keycloak logout URL (ends SSO session)
        window.location.href = logoutUrl;
      } catch (error) {
        console.error("Logout failed:", error);

        // Clear anyway and fallback to login page
        localStorage.clear();
        sessionStorage.clear();
        setIsLoggedIn(false);
      }
    };

    fetchConfigAndLogout();
  }, [setIsLoggedIn, baseUrl]);

  return <div>Logging out...</div>;
};

export default Logout;
