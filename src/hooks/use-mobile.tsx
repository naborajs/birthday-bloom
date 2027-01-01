import * as React from "react";

const MOBILE_BREAKPOINT = 768;
const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;

function subscribe(callback: () => void) {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return () => {};
    }
    const mql = window.matchMedia(MOBILE_QUERY);
    mql.addEventListener("change", callback);
    window.addEventListener("resize", callback, { passive: true });
    return () => {
        mql.removeEventListener("change", callback);
        window.removeEventListener("resize", callback);
    };
}

function getSnapshot(): boolean {
    return typeof window !== "undefined" ? window.innerWidth < MOBILE_BREAKPOINT : false;
}

function getServerSnapshot(): boolean {
    return false;
}

export function useIsMobile(): boolean {
    return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
