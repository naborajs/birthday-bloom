import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MotionGlobalConfig } from 'framer-motion';
import { FakeChatScene } from '@/components/birthday/FakeChatScene';
import { useBirthdayStore } from '@/features/core/store/useBirthdayStore';

// Mock SoundManager to prevent audio exceptions
vi.mock('@/components/birthday/SoundManager', () => {
    // Same object on every render like the real hook, otherwise each keystroke restarts the typing
    const sounds = {
        playType: vi.fn(),
        playWhoosh: vi.fn(),
        playReveal: vi.fn(),
        playPop: vi.fn(),
        playFanfare: vi.fn(),
        startMusic: vi.fn(),
    };
    return { useSoundManager: () => sounds };
});

describe('FakeChatScene Component (Instagram DM Style)', () => {
    beforeEach(() => {
        useBirthdayStore.setState({
            config: {
                name: 'My Love',
                age: 22,
                gender: 'female',
                relationship: 'partner',
                favoriteColor: '#FF2A6D',
                favoriteEmojis: ['💖', '🌹'],
                interests: ['music', 'travel'],
                customMessage: 'Happy Birthday!',
                birthdayDate: new Date('2026-07-14'),
            },
        });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        MotionGlobalConfig.skipAnimations = false;
    });

    it('keeps decorative chat icons out of the tab order and accessibility tree', () => {
        render(<FakeChatScene onComplete={vi.fn()} />);

        expect(screen.getByText('My Love')).toBeInTheDocument();
        expect(screen.getByText(/Today • 12:00 AM/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /send message/i })).toBeEnabled();
        for (const label of [
            'Go back', 'Voice call', 'Video call', 'Chat details',
            'Open camera', 'Record voice note', 'Attach photo', 'Add sticker or emoji',
        ]) {
            const icon = screen.getByLabelText(label);
            expect(icon).toBeDisabled();
            expect(icon).toHaveAttribute('aria-hidden', 'true');
        }
    });

    it('renders simulated iOS status bar with time indicator', () => {
        const onComplete = vi.fn();
        render(<FakeChatScene onComplete={onComplete} />);
        expect(screen.getByText('9:41')).toBeInTheDocument();
    });

    it('lets keyboard users react to a message and activate a heart badge', () => {
        render(<FakeChatScene onComplete={vi.fn()} />);
        const message = screen.getByRole('button', { name: /hey my love/i });
        const badge = screen.getByRole('button', { name: /burst hearts/i });

        expect(badge).toBeInstanceOf(HTMLButtonElement);
        fireEvent.click(badge, { detail: 0 });
        expect(screen.getAllByTestId('floating-heart').length).toBeGreaterThan(0);
        expect(message).toBeInstanceOf(HTMLButtonElement);
        fireEvent.click(message, { detail: 0 });
        expect(message).toHaveAttribute('aria-pressed', 'true');
    });

    it('requires two taps on the same message for a pointer reaction', () => {
        vi.useFakeTimers();
        render(<FakeChatScene onComplete={vi.fn()} />);
        const message = screen.getByRole('button', { name: /hey my love/i });

        fireEvent.click(screen.getByRole('button', { name: /special about today/i }), { detail: 1 });
        fireEvent.click(message, { detail: 1 });
        expect(message).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(message, { detail: 2 });
        expect(message).toHaveAttribute('aria-pressed', 'true');
    });

    it('renders the interactive virtual mobile keypad, predictive suggestion bar, and key callout magnifier when pressed', () => {
        const onComplete = vi.fn();
        render(<FakeChatScene onComplete={onComplete} />);

        const keypad = screen.getByTestId('virtual-mobile-keypad');
        expect(keypad).toBeInTheDocument();

        const predictiveBar = screen.getByTestId('keypad-predictive-bar');
        expect(predictiveBar).toBeInTheDocument();

        const keyH = keypad.querySelector('button[data-key="h"]') as HTMLButtonElement;
        expect(keyH).toBeInTheDocument();
        expect(keyH.getAttribute('data-active')).toBe('false');

        fireEvent.click(keyH);
        expect(keyH.getAttribute('data-active')).toBe('true');
        expect(screen.getByTestId('key-callout-popup')).toBeInTheDocument();

        const backspaceBtn = screen.getByRole('button', { name: /backspace/i });
        expect(backspaceBtn).toBeInTheDocument();
        const keyboardSendBtn = screen.getByRole('button', { name: /keyboard send/i });
        expect(keyboardSendBtn).toBeInTheDocument();
    });

    it("does not render a duplicate Skip control (Index provides the bottom-right Skip button)", () => {
        MotionGlobalConfig.skipAnimations = true;
        render(<FakeChatScene onComplete={vi.fn()} />);

        expect(screen.queryByRole('button', { name: /skip/i })).toBeNull();
    });

    it("portals floating hearts to document.body so the transformed phone frame cannot clip them", () => {
        MotionGlobalConfig.skipAnimations = true;
        const onComplete = vi.fn();
        const { container } = render(<FakeChatScene onComplete={onComplete} />);

        const badge = screen.getByRole('button', { name: /Floating celebration badge 1/i });
        fireEvent.click(badge);

        const hearts = document.querySelectorAll('[data-testid="floating-heart"]');
        expect(hearts.length).toBeGreaterThan(0);
        hearts.forEach((heart) => {
            expect(heart.parentElement).toBe(document.body);
            expect(container.contains(heart)).toBe(false);
        });
    });

    it('types Hindi conjuncts as whole characters', async () => {
        vi.useFakeTimers();
        MotionGlobalConfig.skipAnimations = true;
        useBirthdayStore.setState({
            config: { ...useBirthdayStore.getState().config, language: 'hi' },
        });
        render(<FakeChatScene onComplete={vi.fn()} />);

        const typed: string[] = [];
        for (let i = 0; i < 80; i++) {
            await act(() => vi.advanceTimersByTimeAsync(25));
            typed.push(screen.getByTestId('keypad-predictive-bar').textContent ?? '');
        }

        // जन्मदिन goes straight from ज to जन्म, never through a dangling जन्
        expect(typed.some((text) => text.includes('"जन्म"'))).toBe(true);
        expect(typed.some((text) => text.includes('"जन्"'))).toBe(false);
    });

    it('writes the current domain in the surprise message', async () => {
        vi.useFakeTimers();
        vi.stubGlobal('location', { hostname: 'party.example.com', host: 'party.example.com' });
        MotionGlobalConfig.skipAnimations = true;
        render(<FakeChatScene onComplete={vi.fn()} />);

        const text = () => document.body.textContent ?? '';
        for (let i = 0; i < 400 && !text().includes('Open your surprise: party.example.com'); i++) {
            await act(() => vi.advanceTimersByTimeAsync(50));
        }

        expect(text()).toContain('Open your surprise: party.example.com');
        expect(text()).not.toContain('vercel.app');
    });
});
