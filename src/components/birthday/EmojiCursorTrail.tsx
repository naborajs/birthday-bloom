import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { getTemplateEmojiKit, pickTemplateEmoji } from "@/config/emojiKits";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { useIsMobile } from "@/hooks/use-mobile";
interface TrailParticle {
    id: number;
    emoji: string;
    x: number;
    y: number;
    size: number;
    drift: number;
    rise: number;
    rotate: number;
    duration: number;
    expiresAt: number;
}
const MAX_PARTICLES_DESKTOP = 28;
const MIN_DISTANCE_DESKTOP = 22;
const MIN_DURATION_S = 0.85;
const MAX_DURATION_S = 1.3;
const CLEANUP_DELAY_MS = 120;
const MAX_LIFETIME_MS = MAX_DURATION_S * 1000 + CLEANUP_DELAY_MS;

const TrailEmojiSpan = memo(({ particle }: { particle: TrailParticle }) => (
    <motion.span
        initial={{
            x: particle.x,
            y: particle.y,
            opacity: 0,
            scale: 0.45,
            rotate: 0,
        }}
        animate={{
            x: particle.x + particle.drift,
            y: particle.y - particle.rise,
            opacity: [0, 0.95, 0],
            scale: [0.45, 1.08, 0.72],
            rotate: particle.rotate,
        }}
        transition={{ duration: particle.duration, ease: [0.22, 1, 0.36, 1] }}
        className="absolute left-0 top-0 select-none will-change-transform"
        style={{
            fontSize: particle.size,
            textShadow: "0 6px 12px rgba(0,0,0,0.24)",
        }}
    >
        {particle.emoji}
    </motion.span>
));
TrailEmojiSpan.displayName = "TrailEmojiSpan";

export const EmojiCursorTrail = () => {
    const [particles, setParticles] = useState<TrailParticle[]>([]);
    const { relationship, gender, favoriteEmojis, interests } = useBirthdayStore(
        useShallow(({ config }) => ({
            relationship: config.relationship,
            gender: config.gender,
            favoriteEmojis: config.favoriteEmojis,
            interests: config.interests,
        }))
    );
    const kit = useMemo(
        () => getTemplateEmojiKit({ relationship, gender, favoriteEmojis, interests }),
        [relationship, gender, favoriteEmojis, interests]
    );
    const isMobile = useIsMobile();
    const reduceMotion = useReducedMotion();
    const rafRef = useRef<number | null>(null);
    const pointerRef = useRef<{
        x: number;
        y: number;
        type: string;
    } | null>(null);
    const lastEmitRef = useRef<{
        x: number;
        y: number;
        time: number;
    } | null>(null);
    const cleanupTimerRef = useRef<number | undefined>(undefined);
    const idRef = useRef(0);
    useEffect(() => {
        if (reduceMotion || isMobile || typeof window === "undefined")
            return undefined;
        const maxParticles = MAX_PARTICLES_DESKTOP;
        const minDistance = MIN_DISTANCE_DESKTOP;
        const minDelay = 45;
        const emitParticle = () => {
            rafRef.current = null;
            const pointer = pointerRef.current;
            if (!pointer)
                return;
            const now = performance.now();
            const last = lastEmitRef.current;
            const distance = last ? Math.hypot(pointer.x - last.x, pointer.y - last.y) : Number.POSITIVE_INFINITY;
            if (last && (distance < minDistance || now - last.time < minDelay))
                return;
            lastEmitRef.current = { x: pointer.x, y: pointer.y, time: now };
            const duration = MIN_DURATION_S + Math.random() * (MAX_DURATION_S - MIN_DURATION_S);
            const particle: TrailParticle = {
                id: idRef.current++,
                emoji: pickTemplateEmoji(kit.cursor),
                x: pointer.x,
                y: pointer.y,
                size: 20 + Math.random() * 16,
                drift: (Math.random() - 0.5) * 72,
                rise: 72 + Math.random() * 68,
                rotate: (Math.random() - 0.5) * 110,
                duration,
                expiresAt: now + duration * 1000 + CLEANUP_DELAY_MS,
            };
            // Finished particles are invisible, so they leave together with the next new one.
            // When the pointer stops, a single timer clears what is left.
            setParticles((current) => [
                ...current.filter((item) => item.expiresAt > now).slice(-(maxParticles - 1)),
                particle,
            ]);
            window.clearTimeout(cleanupTimerRef.current);
            cleanupTimerRef.current = window.setTimeout(() => setParticles([]), MAX_LIFETIME_MS);
        };
        const handlePointerMove = (event: PointerEvent) => {
            if (event.pointerType === "touch")
                return;
            pointerRef.current = { x: event.clientX, y: event.clientY, type: event.pointerType };
            if (rafRef.current === null) {
                rafRef.current = window.requestAnimationFrame(emitParticle);
            }
        };
        const handlePointerLeave = () => {
            pointerRef.current = null;
            lastEmitRef.current = null;
        };
        window.addEventListener("pointermove", handlePointerMove, { passive: true });
        window.addEventListener("pointerleave", handlePointerLeave);
        window.addEventListener("blur", handlePointerLeave);
        return () => {
            window.removeEventListener("pointermove", handlePointerMove);
            window.removeEventListener("pointerleave", handlePointerLeave);
            window.removeEventListener("blur", handlePointerLeave);
            if (rafRef.current !== null)
                window.cancelAnimationFrame(rafRef.current);
            window.clearTimeout(cleanupTimerRef.current);
        };
    }, [isMobile, kit.cursor, reduceMotion]);
    if (reduceMotion || isMobile)
        return null;
    return (<div className="fixed inset-0 pointer-events-none z-[90] overflow-hidden">
      {particles.map((particle) => (<TrailEmojiSpan key={particle.id} particle={particle} />))}
    </div>);
};
