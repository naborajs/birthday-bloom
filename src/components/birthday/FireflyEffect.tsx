import { useMemo } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface Firefly {
    id: number;
    x: number;
    y: number;
    delay: number;
    duration: number;
    size: number;
}
export const FireflyEffect = ({ intensity = 15 }) => {
    const isMobile = useIsMobile();
    const fireflies: Firefly[] = useMemo(() => Array.from({ length: intensity }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 2,
        duration: 4 + Math.random() * 2,
        size: 2 + Math.random() * 3,
    })), [intensity]);
    return (<div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
      {fireflies.map((firefly) => (<div key={firefly.id} className="absolute rounded-full" style={{
                left: `${firefly.x}%`,
                top: `${firefly.y}%`,
                width: firefly.size,
                height: firefly.size,
                backgroundColor: "#FFD700",
                boxShadow: isMobile ? undefined : "0 0 8px #FFD700",
                animation: `firefly-float ${firefly.duration}s ease-in-out ${firefly.delay}s infinite`,
            }}/>))}
    </div>);
};
