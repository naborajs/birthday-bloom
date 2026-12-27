import { useState, useEffect, useMemo, useRef } from "react";
import { splitGraphemes } from "@/utils/textUtils";

interface TypeWriterProps {
    text: string;
    speed?: number;
    delay?: number;
    className?: string;
    onComplete?: () => void;
    cursor?: boolean;
}

export const TypeWriter = ({ text, speed = 45, delay = 0, className = "", onComplete, cursor = true, }: TypeWriterProps) => {
    const graphemes = useMemo(() => splitGraphemes(text), [text]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [started, setStarted] = useState(false);
    const [done, setDone] = useState(false);
    const onCompleteRef = useRef(onComplete);
    useEffect(() => {
        onCompleteRef.current = onComplete;
    });

    useEffect(() => {
        setCurrentIndex(0);
        setDone(false);
        setStarted(false);
        const delayTimer = setTimeout(() => setStarted(true), delay);
        return () => clearTimeout(delayTimer);
    }, [text, delay]);

    useEffect(() => {
        if (!started)
            return;
        if (currentIndex < graphemes.length) {
            const timer = setTimeout(() => {
                setCurrentIndex((prev) => prev + 1);
            }, speed);
            return () => clearTimeout(timer);
        }
        else {
            setDone(true);
            onCompleteRef.current?.();
        }
    }, [started, currentIndex, graphemes.length, speed]);

    if (!started)
        return (
            <span className={className} aria-hidden="true">
                <span className="invisible">{text}</span>
            </span>
        );

    const displayed = graphemes.slice(0, currentIndex).join("");

    return (
        <span className={className}>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
                {displayed}
                {cursor && !done && (
                    <span className="inline-block w-[3px] h-[1em] ml-1 bg-primary animate-blink align-middle" />
                )}
            </span>
        </span>
    );
};

