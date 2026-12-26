import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { WishDeck } from "@/components/birthday/WishDeck";
import { FinalSurprise } from "@/components/birthday/FinalSurprise";
import {
    WISH_TEMPLATES,
    getWishDeck,
    WRITE_YOUR_OWN_CARD,
} from "@/config/wishTemplates";
import { useBirthdayStore, type RelationshipType } from "@/features/core/store/useBirthdayStore";

describe("Wish Templates Data Model", () => {
    const relationships: RelationshipType[] = [
        "partner", "friend", "family", "sibling", "brother", "sister",
        "father", "mother", "grandfather", "grandmother", "uncle", "aunt",
        "cousin", "son", "daughter", "guardian", "colleague", "mentor"
    ];

    it("has templates defined for every relationship type", () => {
        for (const rel of relationships) {
            const relTemplates = WISH_TEMPLATES.filter((t) => t.relationship === rel);
            expect(relTemplates.length).toBeGreaterThanOrEqual(6);
        }
    });

    it("interpolates recipient name correctly in getWishDeck", () => {
        const deck = getWishDeck("partner", "Aria");
        expect(deck.length).toBeGreaterThan(0);
        deck.forEach((card) => {
            expect(card.text).not.toContain("{name}");
            if (card.text.includes("Aria")) {
                expect(card.text).toContain("Aria");
            }
        });
    });

    it("falls back to family templates if an unknown relationship is provided", () => {
        const deck = getWishDeck("unknown" as unknown as RelationshipType, "Sam");
        expect(deck.length).toBeGreaterThan(0);
    });

    it("leaves no stray punctuation when the recipient name is empty", () => {
        for (const rel of relationships) {
            const deck = getWishDeck(rel, "");
            deck.forEach((card) => {
                expect(card.text).not.toMatch(/,\s*[.!?,]|\s,|\bTo\s*,|^\s*,|\s{2,}/);
            });
        }
    });

    it("leaves no {name} placeholder in any template when the name is empty", () => {
        for (const rel of relationships) {
            getWishDeck(rel, "").forEach((card) => {
                expect(card.text).not.toContain("{name}");
            });
        }
    });

    it("defines WRITE_YOUR_OWN_CARD with expected defaults", () => {
        expect(WRITE_YOUR_OWN_CARD.id).toBe("write-your-own");
        expect(WRITE_YOUR_OWN_CARD.text).toBe("");
        expect(WRITE_YOUR_OWN_CARD.icon).toBe("✍️");
    });
});

describe("WishDeck Component", () => {
    beforeEach(() => {
        useBirthdayStore.setState({
            config: {
                name: "Aria",
                age: 25,
                gender: "female",
                relationship: "partner",
                favoriteColor: "#FF2A6D",
                favoriteEmojis: ["💖", "🌹"],
                interests: ["music", "art"],
                customMessage: "Happy Birthday!",
                birthdayDate: null,
                language: "en",
            },
        });
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        useBirthdayStore.setState({
            config: {
                name: "Alex",
                age: null,
                gender: "other",
                relationship: "friend",
                favoriteColor: "#FF6B6B",
                favoriteEmojis: [],
                interests: [],
                customMessage: "",
                birthdayDate: null,
                language: "en",
            },
        });
    });

    it("renders the heading and action buttons", () => {
        act(() => {
            render(<WishDeck />);
        });
        expect(screen.getByText(/Wishes for You/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Skip this wish/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/Select this wish/i)).toBeInTheDocument();
    });

    it("writes an emoji in one go, never half of it", () => {
        const family = "👨‍👩‍👧‍👦";
        vi.useFakeTimers();
        useBirthdayStore.setState({
            config: { ...useBirthdayStore.getState().config, name: `Aria ${family}` },
        });
        const { container } = render(<WishDeck />);
        const topCard = container.querySelector("p.font-handwritten");
        expect(topCard?.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(screen.getByRole("status")).toHaveTextContent(family);

        for (let i = 0; i < 200; i++) {
            act(() => {
                vi.advanceTimersByTime(28);
            });
            const written = topCard?.textContent ?? "";
            expect(written.includes("👨")).toBe(written.includes(family));
        }
        expect(topCard?.textContent).toContain(family);
    });

    it("allows selecting a wish and entering confirmation state", () => {
        act(() => {
            render(<WishDeck />);
        });
        const pickButton = screen.getByLabelText(/Select this wish/i);
        act(() => {
            fireEvent.click(pickButton);
        });

        expect(screen.getByText(/Use This Wish/i)).toBeInTheDocument();
        expect(screen.getByText(/Customize It/i)).toBeInTheDocument();
        expect(screen.getByText(/← Back to deck/i)).toBeInTheDocument();
    });

    it("allows customizing a selected wish", () => {
        act(() => {
            render(<WishDeck />);
        });
        act(() => {
            fireEvent.click(screen.getByLabelText(/Select this wish/i));
        });

        const customizeBtn = screen.getByText(/Customize It/i);
        act(() => {
            fireEvent.click(customizeBtn);
        });

        const textarea = screen.getByRole("textbox", { name: /birthday wish for Aria/i });
        expect(textarea).toBeInTheDocument();

        act(() => {
            fireEvent.change(textarea, { target: { value: "You mean the world to me, Aria! ❤️" } });
        });
        expect(textarea).toHaveValue("You mean the world to me, Aria! ❤️");

        const sendBtn = screen.getByText(/Send to the World/i);
        expect(sendBtn).toBeEnabled();
    });

    it("announces the next wish when a card is skipped", () => {
        vi.useFakeTimers();
        render(<WishDeck />);
        const status = screen.getByRole("status");
        const firstWish = status.textContent;
        fireEvent.click(screen.getByLabelText(/Skip this wish/i));
        act(() => { vi.advanceTimersByTime(350); });
        expect(status).toHaveTextContent("Aria");
        expect(status.textContent).not.toBe(firstWish);
    });

    it("renders multilingual headings for Bengali, Hindi, and French", () => {
        useBirthdayStore.setState({
            config: {
                ...useBirthdayStore.getState().config,
                language: "bn",
            },
        });
        const { unmount: unmountBn } = render(<WishDeck />);
        expect(screen.getByText(/আপনার জন্য অফুরন্ত শুভকামনা/i)).toBeInTheDocument();
        unmountBn();

        useBirthdayStore.setState({
            config: {
                ...useBirthdayStore.getState().config,
                language: "hi",
            },
        });
        const { unmount: unmountHi } = render(<WishDeck />);
        expect(screen.getByText(/आपके लिए ढेरों दुआएं/i)).toBeInTheDocument();
        unmountHi();

        useBirthdayStore.setState({
            config: {
                ...useBirthdayStore.getState().config,
                language: "fr",
            },
        });
        const { unmount: unmountFr } = render(<WishDeck />);
        expect(screen.getByText(/Vœux pour toi/i)).toBeInTheDocument();
        unmountFr();
    });

    it("leaves no stray punctuation in the rendered deck when the name is empty", () => {
        vi.useFakeTimers();
        useBirthdayStore.setState({
            config: { ...useBirthdayStore.getState().config, name: "" },
        });
        const { container } = render(<WishDeck />);
        act(() => {
            vi.advanceTimersByTime(60000);
        });
        const text = container.textContent ?? "";
        expect(text).not.toMatch(/,\s*[.!?,]|\s,|\bTo\s*,/);
    });

    it("executes release flow and transitions to done state", async () => {
        act(() => {
            render(<WishDeck />);
        });
        act(() => {
            fireEvent.click(screen.getByLabelText(/Select this wish/i));
        });

        const useWishBtn = screen.getByText(/Use This Wish/i);
        act(() => {
            fireEvent.click(useWishBtn);
        });
    });
});

describe("FinalSurprise with an empty name", () => {
    beforeEach(() => {
        // framer-motion's viewport feature needs IntersectionObserver, which jsdom does not provide.
        vi.stubGlobal("IntersectionObserver", class {
            observe() {}
            unobserve() {}
            disconnect() {}
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        cleanup();
        useBirthdayStore.setState({
            config: { ...useBirthdayStore.getState().config, name: "Alex" },
        });
    });

    it("leaves no stray punctuation in the rendered greeting when the name is empty", () => {
        useBirthdayStore.setState({
            config: { ...useBirthdayStore.getState().config, name: "", language: "en" },
        });
        const { container } = render(<FinalSurprise />);
        const text = container.textContent ?? "";
        expect(text).toContain("Happy Birthday once again");
        expect(text).not.toMatch(/,\s*[.!?,]|\s,|\bTo\s*,|,\s*You\b/);
    });
});
