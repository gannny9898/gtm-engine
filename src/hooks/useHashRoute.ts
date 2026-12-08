
import { useEffect, useState } from "react";

// Simple hash-based routing (#/dashboard, #/icps, ...) without a library.
// The ?business=<id> query string is kept separately, so refresh still
// reopens the same business on the same page.

export const ROUTES = ["dashboard", "business", "icps", "prospects", "settings"] as const;
export type Route = (typeof ROUTES)[number];

function readRoute(): Route {
  const value = window.location.hash.replace(/^#\/?/, "");
  return (ROUTES as readonly string[]).includes(value) ? (value as Route) : "dashboard";
}

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const handleChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", handleChange);
    return () => window.removeEventListener("hashchange", handleChange);
  }, []);

  function navigate(next: Route) {
    if (next !== route) {
      window.location.hash = `/${next}`;
      window.scrollTo({ top: 0 });
    }
  }

  return { route, navigate };
}
