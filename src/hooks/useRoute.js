import { useState, useEffect } from "react";

// The five pages of the app. Hash links (#/claim) need no server setup and
// work the same on Vercel, locally and in any browser.
export const ROUTES = ["home", "claim", "collect", "trade", "activity"];

function parse() {
  const match = window.location.hash.match(/^#\/([a-z]+)/);
  const route = match && match[1];
  return ROUTES.includes(route) ? route : "home";
}

export const routeHref = (route) => `#/${route}`;

export function useRoute() {
  const [route, setRoute] = useState(parse);

  useEffect(() => {
    function onChange() {
      setRoute(parse());
      window.scrollTo({ top: 0 });
    }
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return route;
}
