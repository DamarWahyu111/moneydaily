"use client";

import { useEffect } from "react";

export const SESSION_STORAGE_KEY = "kas_session_token";

export function saveClientSessionToken(token?: string) {
  if (!token || typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function clearClientSessionToken() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function FetchSessionBridge() {
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      try {
        const token = localStorage.getItem(SESSION_STORAGE_KEY);
        if (token) {
          const urlStr =
            typeof input === "string"
              ? input
              : input instanceof URL
                ? input.toString()
                : input.url;
          const isSameOrigin =
            urlStr.startsWith("/") || urlStr.startsWith(window.location.origin);
          if (isSameOrigin) {
            const headers = new Headers(
              init?.headers ??
                (input instanceof Request ? input.headers : undefined),
            );
            if (!headers.has("x-kas-session")) {
              headers.set("x-kas-session", token);
            }
            return originalFetch(input, { ...init, headers });
          }
        }
      } catch {
        // Fallback to original fetch
      }
      return originalFetch(input, init);
    };
    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
