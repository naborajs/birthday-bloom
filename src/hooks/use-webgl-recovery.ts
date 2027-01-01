import { useEffect, useRef, useState } from "react";

/**
 * Tracks whether a canvas has lost its WebGL context. Three.js restores its own GPU state,
 * so the canvas has to stay mounted meanwhile.
 */
export const useWebGLRecovery = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [contextLost, setContextLost] = useState(false);
    const [restoreCount, setRestoreCount] = useState(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        const handleLost = (event: Event) => {
            event.preventDefault();
            setContextLost(true);
        };
        const handleRestored = () => {
            setContextLost(false);
            setRestoreCount((count) => count + 1);
        };
        canvas.addEventListener("webglcontextlost", handleLost);
        canvas.addEventListener("webglcontextrestored", handleRestored);
        return () => {
            canvas.removeEventListener("webglcontextlost", handleLost);
            canvas.removeEventListener("webglcontextrestored", handleRestored);
        };
    }, []);

    return { canvasRef, contextLost, restoreCount };
};
