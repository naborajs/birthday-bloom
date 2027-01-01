import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import { useIsMobile } from "@/hooks/use-mobile";
interface PremiumFireworksProps {
    runKey: number;
}
interface Firework {
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    vx: number;
    vy: number;
    color: string;
    life: number;
    trail: Array<{
        x: number;
        y: number;
    }>;
}
interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    remainingLife: number;
    maxLife: number;
    size: number;
    gravity: number;
    drag: number;
}
interface Flash {
    x: number;
    y: number;
    radius: number;
    life: number;
    color: string;
}
const palette = ["#f97316", "#facc15", "#38bdf8", "#fb7185", "#a78bfa", "#34d399", "#ffffff"];
const FLASH_SPRITE_SIZE = 256;
// A flash only changes in size and opacity, so its gradient is drawn once per color and then reused.
// The opacity is kept low because flashes appear behind headings and quiz text.
const createFlashSprite = (color: string) => {
    const sprite = document.createElement("canvas");
    sprite.width = FLASH_SPRITE_SIZE;
    sprite.height = FLASH_SPRITE_SIZE;
    const spriteContext = sprite.getContext("2d");
    if (!spriteContext)
        return sprite;
    const center = FLASH_SPRITE_SIZE / 2;
    const gradient = spriteContext.createRadialGradient(center, center, 0, center, center, center);
    gradient.addColorStop(0, "rgba(255,255,255,0.45)");
    gradient.addColorStop(0.25, `${color}40`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    spriteContext.fillStyle = gradient;
    spriteContext.fillRect(0, 0, FLASH_SPRITE_SIZE, FLASH_SPRITE_SIZE);
    return sprite;
};
export const PremiumFireworks = ({ runKey }: PremiumFireworksProps) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const reduceMotion = useReducedMotion();
    const isMobile = useIsMobile();
    useEffect(() => {
        if (!runKey || reduceMotion || typeof window === "undefined")
            return undefined;
        const canvas = canvasRef.current;
        if (!canvas)
            return undefined;
        const context = canvas.getContext("2d", { alpha: true });
        if (!context)
            return undefined;
        let raf = 0;
        let launchTimer = 0;
        let running = true;
        let lastTime = performance.now();
        let launched = 0;
        const maxLaunches = isMobile ? 8 : 14;
        const launchWindow = isMobile ? 2500 : 3300;
        const totalDuration = launchWindow + 2300;
        const startTime = performance.now();
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const fireworks: Firework[] = [];
        const particles: Particle[] = [];
        const flashes: Flash[] = [];
        const flashSprites = new Map<string, HTMLCanvasElement>();
        let width = 0;
        let height = 0;
        let resizePending = false;
        const resize = () => {
            resizePending = false;
            // A mobile address bar only changes the height. Keep the tallest canvas, because resizing clears it.
            if (window.innerWidth === width && window.innerHeight <= height)
                return;
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        // Applied at the next frame, so a burst of events resizes once
        const requestResize = () => {
            resizePending = true;
        };
        const launch = () => {
            if (!running || launched >= maxLaunches)
                return;
            const launchPositions = [0.12, 0.28, 0.5, 0.72, 0.88];
            const x = launchPositions[launched % launchPositions.length] * width + (Math.random() - 0.5) * 48;
            // The canvas can be taller than the screen, so aim at the part that is visible.
            const visibleHeight = window.innerHeight;
            const y = visibleHeight + 24;
            const targetX = Math.min(width - 40, Math.max(40, x + (Math.random() - 0.5) * width * 0.36));
            const targetY = visibleHeight * (0.16 + Math.random() * 0.36);
            const speed = isMobile ? 9 : 11;
            const angle = Math.atan2(targetY - y, targetX - x);
            fireworks.push({
                x,
                y,
                targetX,
                targetY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: palette[Math.floor(Math.random() * palette.length)],
                life: 1,
                trail: [],
            });
            launched += 1;
            launchTimer = window.setTimeout(launch, 180 + Math.random() * (isMobile ? 260 : 180));
        };
        const explode = (firework: Firework) => {
            const particleCount = isMobile ? 42 : 72;
            flashes.push({ x: firework.x, y: firework.y, radius: 18, life: 1, color: firework.color });
            for (let i = 0; i < particleCount; i += 1) {
                const maxLife = 54 + Math.random() * 34;
                const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.12;
                const speed = 1.8 + Math.random() * (isMobile ? 4 : 6);
                particles.push({
                    x: firework.x,
                    y: firework.y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    color: Math.random() > 0.25 ? firework.color : palette[Math.floor(Math.random() * palette.length)],
                    remainingLife: maxLife,
                    maxLife,
                    size: 1.2 + Math.random() * 2.4,
                    gravity: 0.035 + Math.random() * 0.025,
                    drag: 0.982 + Math.random() * 0.01,
                });
            }
        };
        const draw = (time: number) => {
            const delta = Math.min(32, time - lastTime) / 16.67;
            lastTime = time;
            if (resizePending)
                resize();
            context.globalCompositeOperation = "destination-out";
            context.fillStyle = "rgba(0, 0, 0, 0.18)";
            context.fillRect(0, 0, width, height);
            context.globalCompositeOperation = "lighter";
            for (let i = fireworks.length - 1; i >= 0; i -= 1) {
                const firework = fireworks[i];
                firework.trail.push({ x: firework.x, y: firework.y });
                if (firework.trail.length > 12)
                    firework.trail.shift();
                firework.x += firework.vx * delta;
                firework.y += firework.vy * delta;
                firework.vy += 0.025 * delta;
                if (firework.trail.length > 0) {
                    context.beginPath();
                    context.strokeStyle = `${firework.color}b4`;
                    context.lineWidth = 2;
                    context.moveTo(firework.trail[0].x, firework.trail[0].y);
                    for (let t = 0; t < firework.trail.length; t += 1) {
                        const point = firework.trail[t];
                        context.lineTo(point.x, point.y);
                    }
                    context.lineTo(firework.x, firework.y);
                    context.stroke();
                }
                context.beginPath();
                context.fillStyle = firework.color;
                context.arc(firework.x, firework.y, 2.8, 0, Math.PI * 2);
                context.fill();
                // Lightweight luminous aura without software shadowBlur
                context.beginPath();
                context.fillStyle = `${firework.color}40`;
                context.arc(firework.x, firework.y, 5.5, 0, Math.PI * 2);
                context.fill();
                if (firework.y <= firework.targetY || Math.hypot(firework.x - firework.targetX, firework.y - firework.targetY) < 28) {
                    explode(firework);
                    fireworks[i] = fireworks[fireworks.length - 1];
                    fireworks.pop();
                }
            }
            for (let i = particles.length - 1; i >= 0; i -= 1) {
                const particle = particles[i];
                particle.vx *= particle.drag;
                particle.vy = particle.vy * particle.drag + particle.gravity * delta;
                particle.x += particle.vx * delta;
                particle.y += particle.vy * delta;
                particle.remainingLife -= delta;
                const life = Math.max(0, particle.remainingLife / particle.maxLife);
                const pRadius = particle.size * life;
                context.fillStyle = particle.color;
                // Outer glow halo (GPU-accelerated, zero-software-blur)
                context.globalAlpha = life * 0.2;
                context.beginPath();
                context.arc(particle.x, particle.y, pRadius * 2.2, 0, Math.PI * 2);
                context.fill();
                // Core particle
                context.globalAlpha = life * 0.86;
                context.beginPath();
                context.arc(particle.x, particle.y, pRadius, 0, Math.PI * 2);
                context.fill();
                if (life <= 0 || particle.y > height + 40) {
                    particles[i] = particles[particles.length - 1];
                    particles.pop();
                }
            }
            for (let i = flashes.length - 1; i >= 0; i -= 1) {
                const flash = flashes[i];
                let sprite = flashSprites.get(flash.color);
                if (!sprite) {
                    sprite = createFlashSprite(flash.color);
                    flashSprites.set(flash.color, sprite);
                }
                const flashRadius = flash.radius * 5;
                context.globalAlpha = flash.life;
                context.drawImage(sprite, flash.x - flashRadius, flash.y - flashRadius, flashRadius * 2, flashRadius * 2);
                flash.radius += 6 * delta;
                flash.life -= 0.055 * delta;
                if (flash.life <= 0) {
                    flashes[i] = flashes[flashes.length - 1];
                    flashes.pop();
                }
            }
            context.globalAlpha = 1;
            const elapsed = time - startTime;
            if (elapsed > totalDuration && fireworks.length === 0 && particles.length === 0 && flashes.length === 0) {
                context.clearRect(0, 0, width, height);
                running = false;
                return;
            }
            raf = window.requestAnimationFrame(draw);
        };
        resize();
        context.clearRect(0, 0, width, height);
        launch();
        raf = window.requestAnimationFrame(draw);
        window.addEventListener("resize", requestResize);
        return () => {
            running = false;
            window.clearTimeout(launchTimer);
            window.cancelAnimationFrame(raf);
            window.removeEventListener("resize", requestResize);
            fireworks.length = 0;
            particles.length = 0;
            flashes.length = 0;
            context.clearRect(0, 0, width, height);
        };
    }, [isMobile, reduceMotion, runKey]);
    return (<canvas ref={canvasRef} className="fixed inset-0 z-[95] pointer-events-none" aria-hidden="true"/>);
};
