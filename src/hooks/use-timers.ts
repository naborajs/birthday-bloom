import { useCallback, useEffect, useMemo, useRef } from "react";
import { useIsPresent } from "framer-motion";

type TimerId = ReturnType<typeof setTimeout>;

/**
 * Timeouts that are cleared when the component unmounts, or when AnimatePresence starts its exit.
 * Without the second case a skipped scene could still move the app to another phase while it fades out.
 */
export const useTimers = () => {
    const timersRef = useRef(new Set<TimerId>());
    const isPresent = useIsPresent();
    const isPresentRef = useRef(isPresent);

    const clearTimers = useCallback(() => {
        timersRef.current.forEach(clearTimeout);
        timersRef.current.clear();
    }, []);

    const addTimer = useCallback((fn: () => void, ms: number) => {
        if (!isPresentRef.current) return;
        const id: TimerId = setTimeout(() => {
            timersRef.current.delete(id);
            fn();
        }, ms);
        timersRef.current.add(id);
    }, []);

    useEffect(() => {
        isPresentRef.current = isPresent;
        if (!isPresent) clearTimers();
    }, [isPresent, clearTimers]);

    useEffect(() => clearTimers, [clearTimers]);

    return useMemo(() => ({ addTimer, clearTimers }), [addTimer, clearTimers]);
};
