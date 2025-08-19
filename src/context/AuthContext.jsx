// src/context/AuthContext.js
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);
  const inactivityTimer       = useRef();
  const hideTimer             = useRef();
  const tokenExpiry           = useRef(null); // store expiry timestamp
  const TIMEOUT               = 10 * 60 * 1000; // 10 minutes
  const REFRESH_THRESHOLD     = 10 * 60 * 1000;  // refresh if < 2 min left

  useEffect(() => {
    const token    = sessionStorage.getItem('token');
    const userData = sessionStorage.getItem('user');
    const expiry   = sessionStorage.getItem('tokenExpiry');

    if (token && userData && expiry) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(JSON.parse(userData));
      tokenExpiry.current = Number(expiry);
    }
    setLoading(false);
  }, []);

  const logout = () => {
    sessionStorage.clear();
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
    window.location.href = '/login';
  };

  const refreshToken = async () => {
    try {
      const { data } = await axios.post(
        'https://25770bzk-5006.inc1.devtunnels.ms/api/auth/refresh',
        {}, // body if required
        { withCredentials: true } // if cookies are used
      );

      const { token, expiresIn } = data;
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('tokenExpiry', Date.now() + expiresIn * 1000);
      tokenExpiry.current = Date.now() + expiresIn * 1000;

    } catch (err) {
      console.error('Token refresh failed:', err);
      logout();
    }
  };

  const resetInactivity = () => {
    clearTimeout(inactivityTimer.current);

    inactivityTimer.current = setTimeout(() => {
      logout();
    }, TIMEOUT);

    // if token is close to expiring, refresh it
    if (tokenExpiry.current && tokenExpiry.current - Date.now() < REFRESH_THRESHOLD) {
      refreshToken();
    }
  };

  const handleVisibilityChange = () => {
    if (document.hidden) {
      hideTimer.current = setTimeout(logout, TIMEOUT);
    } else {
      clearTimeout(hideTimer.current);
      resetInactivity();
    }
  };

  useEffect(() => {
    if (!user) return;

    const events = ['mousemove','mousedown','keydown','touchstart','scroll'];
    events.forEach(ev => window.addEventListener(ev, resetInactivity));
    document.addEventListener('visibilitychange', handleVisibilityChange);

    resetInactivity();

    return () => {
      clearTimeout(inactivityTimer.current);
      clearTimeout(hideTimer.current);
      events.forEach(ev => window.removeEventListener(ev, resetInactivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user]);

  const login = async (email, password) => {
    try {
      const { data } = await axios.post(
        'https://25770bzk-5006.inc1.devtunnels.ms/api/auth/login',
        { email, password }
      );
      const { token, user: fetchedUser, expiresIn } = data;

      sessionStorage.setItem('token', token);
      sessionStorage.setItem('user', JSON.stringify(fetchedUser));
      sessionStorage.setItem('tokenExpiry', Date.now() + expiresIn * 1000);

      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(fetchedUser);
      tokenExpiry.current = Date.now() + expiresIn * 1000;

      resetInactivity();
      return { success: true };
    } catch (err) {
      return {
        success: false,
        error: err.response?.data?.error || 'Login failed'
      };
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};


// // src/context/AuthContext.js
// import React, {
//   createContext,
//   useContext,
//   useState,
//   useEffect,
//   useRef
// } from 'react';
// import axios from 'axios'; 

// const AuthContext = createContext();

// export const useAuth = () => {
//   const ctx = useContext(AuthContext);
//   if (!ctx) throw new Error('useAuth must be used within AuthProvider');
//   return ctx;
// };

// export const AuthProvider = ({ children }) => { 
//   const [user, setUser]       = useState(null);
//   const [loading, setLoading] = useState(true);
//   const inactivityTimer       = useRef();
//   const hideTimer             = useRef();
//   const TIMEOUT = 10 * 60 * 1000; // 10 minutes

//   // 1) On mount: restore session if present
//   useEffect(() => {
//     const token    = sessionStorage.getItem('token');
//     const userData = sessionStorage.getItem('user');
//     if (token && userData) {
//       axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
//       setUser(JSON.parse(userData));
//     }
//     setLoading(false);
//   }, []);

//   // 2) Logout helper
//   const logout = () => {
//     sessionStorage.clear();
//     delete axios.defaults.headers.common['Authorization'];
//     setUser(null);
//     // navigate('/login', { replace: true });
//  window.location.href = '/login';
//   };

//   // 3) Reset inactivity timer
//   const resetInactivity = () => {
//     clearTimeout(inactivityTimer.current);
//     inactivityTimer.current = setTimeout(logout, TIMEOUT);
//   };

//   // 4) Handle visibility changes
//   const handleVisibilityChange = () => {
//     if (document.hidden) {
//       // start a timer when hidden
//       hideTimer.current = setTimeout(logout, TIMEOUT);
//     } else {
//       // clear that timer and restart inactivity
//       clearTimeout(hideTimer.current);
//       resetInactivity();
//     }
//   };

//   // 5) When user logs in, wire up all the timers/listeners
//   useEffect(() => {
//     if (!user) return;

//     // Any of these events counts as “active”
//     const events = ['mousemove','mousedown','keydown','touchstart','scroll'];

//     events.forEach(ev => window.addEventListener(ev, resetInactivity));
//     document.addEventListener('visibilitychange', handleVisibilityChange);

//     // initialize
//     resetInactivity();

//     return () => {
//       // cleanup on logout/unmount
//       clearTimeout(inactivityTimer.current);
//       clearTimeout(hideTimer.current);
//       events.forEach(ev => window.removeEventListener(ev, resetInactivity));
//       document.removeEventListener('visibilitychange', handleVisibilityChange);
//     };
//   }, [user]);

//   // 6) Login function
//   const login = async (email, password) => {
//     try {
//       const { data } = await axios.post(
//         'https://25770bzk-5006.inc1.devtunnels.ms/api/auth/login',
//         { email, password }
//       );
//       const { token, user: fetchedUser } = data;
// let accessToken = localStorage.getItem('token');
//       // persist in sessionStorage
//       sessionStorage.setItem('token', token);
//       sessionStorage.setItem('user', JSON.stringify(fetchedUser));

//       axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
//       setUser(fetchedUser);

//       resetInactivity();
//       return { success: true };
//     } catch (err) {
//       return {
//         success: false,
//         error: err.response?.data?.error || 'Login failed'
//       };
//     }
//   };

//   return (
//     <AuthContext.Provider value={{ user, login, logout, loading }}>
//       {!loading && children}
//     </AuthContext.Provider>
//   );
// };
