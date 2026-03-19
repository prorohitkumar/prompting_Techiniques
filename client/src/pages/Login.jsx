import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { setAccessToken } from '../services/api';

const Login = () => {
  const { isLoggedIn, setIsLoggedIn } = useAuth();
  const [showManualLogin, setShowManualLogin] = useState(false);
  const [baseUrl, setBaseUrl] = useState('');
  const navigate = useNavigate();

  const redirectToLogin = (loginUrl, urlParams) => {
    const registrationId = urlParams.get('registration_id');

    if (registrationId) {
      const redirectUrl = new URL(loginUrl);
      redirectUrl.searchParams.set('registration_id', registrationId);
      window.location.href = redirectUrl;
    } else {
      window.location.href = loginUrl;
    }
  };

  useEffect(() => {
    setBaseUrl(window.location.origin);

  }, []);

  useEffect(() => {
    if (!baseUrl) return;
    if (isLoggedIn) return;

    // Build URLs dynamically
    const LOGIN_URL = `${baseUrl}/oauth/v1/redirect`;
    const LOGIN_CALLBACK_URL = `${baseUrl}/oauth/v1/login`;
    const USER_INFO_ENDPOINT = `protocol/openid-connect/userinfo`;

    const urlParams = new URLSearchParams(window.location.search);
    const fromLogout = urlParams.get('logged_out') === 'true';
    const code = urlParams.get('code');

    if (code) {
      // Handle OAuth callback
      const handleCallback = async () => {
        try {
          const params = ['login', 'registration_id', 'session_state', 'iss', 'code'].reduce(
            (acc, param) => ({ ...acc, [param]: urlParams.get(param) }),
            {}
          );

          const response = await axios.post(LOGIN_CALLBACK_URL, params);
          const userinfoUrl = `${params['iss']}/${USER_INFO_ENDPOINT}`;
          if (response.status === 200) {
            const userResponse = await axios.get(userinfoUrl, {
              headers: { Authorization: `Bearer ${response.data.access_token}` },
            });

            localStorage.setItem('user_name', userResponse.data.name);
            setAccessToken(response.data.access_token);
            setIsLoggedIn(true);

            // Handle redirect after login
            const redirectUrl = localStorage.getItem('redirect_after_login');
            if (redirectUrl) {
              localStorage.removeItem('redirect_after_login');
              navigate(redirectUrl);
            } else {
              navigate('/');
            }
          }
        } catch (error) {
          console.error('Login error:', error);
          redirectToLogin(LOGIN_URL, urlParams);
        }
      };

      handleCallback();
    } else if (fromLogout) {
      // User came from logout, show manual login button
      setShowManualLogin(true);
    } else {
      // Default: redirect to login page forcing prompt
      redirectToLogin(LOGIN_URL, urlParams);
    }
  }, [isLoggedIn, setIsLoggedIn, navigate, baseUrl]);

  if (showManualLogin) {
    const LOGIN_URL = `${baseUrl}/oauth/v1/redirect`;
    return (
      <div style={{ padding: 20 }}>
        <h2>You have been logged out.</h2>
        <p>Please click below to log in again.</p>
        <button onClick={() => (window.location.href = LOGIN_URL)}>Login</button>
      </div>
    );
  }

  return <div>Loading...</div>;
};

export default Login;
