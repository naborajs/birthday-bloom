import { useState, useCallback } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { motion } from "framer-motion";
import { useSoundManager } from "./SoundManager";
import { useTranslation } from "@/i18n";

export const SoundToggle = () => {
    const [isMuted, setIsMuted] = useState(false);
    const { setBgVolume, setMuted } = useSoundManager();
    const { isFrench, isBengali, isHindi } = useTranslation();

    const handleToggle = useCallback(() => {
        setIsMuted((prev) => {
            const next = !prev;
            setBgVolume(next ? 0 : 0.25);
            setMuted?.(next);
            return next;
        });
    }, [setBgVolume, setMuted]);

    const label = isMuted
        ? isFrench
            ? "Activer le son"
            : isBengali
            ? "শব্দ চালু করুন"
            : isHindi
            ? "आवाज़ चालू करें"
            : "Unmute Audio"
        : isFrench
        ? "Couper le son"
        : isBengali
        ? "শব্দ বন্ধ করুন"
        : isHindi
        ? "आवाज़ बंद करें"
        : "Mute Audio";

    return (
        <motion.button
            type="button"
            role="button"
            aria-label={label}
            title={label}
            onClick={handleToggle}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.92 }}
            className="fixed top-[max(1rem,env(safe-area-inset-top))] right-[max(1rem,env(safe-area-inset-right))] sm:top-[max(1.5rem,env(safe-area-inset-top))] sm:right-[max(1.5rem,env(safe-area-inset-right))] z-40 p-2.5 sm:p-3 rounded-full bg-black/40 hover:bg-black/50 border border-white/25 backdrop-blur-sm text-white shadow-xl transition-all focus:outline-none focus:ring-2 focus:ring-primary"
        >
            {isMuted ? (
                <VolumeX size={18} className="text-white/80" />
            ) : (
                <Volume2 size={18} className="text-white animate-pulse" />
            )}
        </motion.button>
    );
};
