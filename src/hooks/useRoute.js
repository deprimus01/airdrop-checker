import { useState, useEffect } from "react";
import { flushSync } from "react-dom";

// The six pages of the app. Hash links (#/claim) need no server setup and
// work the same on Vercel, locally and in any browser.
export const ROUTES = ["home", "claim", "collect", "trade", "stake", "activity"];

function parse() {
  const match = window.location.hash.match(/^#\/([a-z]+)/);
  const route = match && match[1];
  return ROUTES.includes(route) ? route : "home";
}

export const routeHref = (route) => `#/${route}`;

export function useRoute() {
  const [route, setRoute] = useState(parse);

  useEffect(() => {
    // Remember where each page was scrolled. Clicking a link opens a page at
    // the top; Back and Forward return to the saved position.
    const positions = {};
    let current = parse();
    let lastY = window.scrollY;
    let viaLink = false;

    function onClick(event) {
      if (event.target.closest?.('a[href^="#/"]')) viaLink = true;
    }
    function onScroll() {
      lastY = window.scrollY;
    }
    function onChange() {
      const next = parse();
      if (next === current) return;
      positions[current] = lastY;
      const dir = ROUTES.indexOf(next) >= ROUTES.indexOf(current) ? "fwd" : "back";
      current = next;
      const top = viaLink ? 0 : positions[next] || 0;
      viaLink = false;
      document.documentElement.dataset.dir = dir;

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.startViewTransition && !still) {
        // The browser slides the old page out and the new one in
        document.startViewTransition(() => {
          flushSync(() => setRoute(next));
          window.scrollTo({ top });
        });
      } else {
        setRoute(next);
        requestAnimationFrame(() => window.scrollTo({ top }));
      }
    }

    document.addEventListener("click", onClick, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onChange);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onChange);
    };
  }, []);

  return route;
}
