import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { act, render, screen, fireEvent, within } from "@testing-library/react";
import { PhotoGallery } from "@/components/birthday/PhotoGallery";
import { BalloonPopGame } from "@/components/birthday/BalloonPopGame";
import { PasswordUnlock } from "@/components/birthday/PasswordUnlock";
import { ShareCelebrationModal } from "@/components/birthday/ShareCelebrationModal";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";

const initialLanguage = useBirthdayStore.getState().config.language;

const setLanguage = (language: string) => {
    act(() => useBirthdayStore.setState((state) => ({
        config: { ...state.config, language },
    })));
};

const getSelectWithOption = (value: string): HTMLSelectElement => {
    const select = Array.from(document.querySelectorAll("select")).find((element) =>
        Array.from(element.options).some((option) => option.value === value),
    );

    if (!select) {
        throw new Error(`Could not find a select containing option "${value}"`);
    }

    return select;
};

const expectLabelForControl = (labelText: string, control: HTMLElement) => {
    const label = screen.getByText(labelText, { selector: "label" });

    expect(control).toHaveAttribute("id");
    expect(label).toHaveAttribute("for", control.id);
};

// Mock canvas-confetti
vi.mock("canvas-confetti", () => ({
    default: vi.fn(),
}));

// Mock framer-motion to render elements cleanly in jsdom
vi.mock("framer-motion", async () => {
    const actual = await vi.importActual("framer-motion");
    const filterMotionProps = (props: Record<string, unknown>) => {
        const {
            initial: _initial,
            animate: _animate,
            exit: _exit,
            transition: _transition,
            variants: _variants,
            whileHover: _whileHover,
            whileTap: _whileTap,
            whileInView: _whileInView,
            whileFocus: _whileFocus,
            whileDrag: _whileDrag,
            layout: _layout,
            layoutId: _layoutId,
            ...domProps
        } = props;
        return domProps;
    };

    return {
        ...actual,
        AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
        motion: {
            p: (props: Record<string, unknown>) => <p {...filterMotionProps(props)} />,
            span: () => <span />,
            h2: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
            div: ({ children, className, onClick, onKeyDown, role, tabIndex, style, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
                <div
                    className={className}
                    onClick={onClick}
                    onKeyDown={onKeyDown}
                    role={role}
                    tabIndex={tabIndex}
                    style={style}
                    {...filterMotionProps(props as Record<string, unknown>)}
                >
                    {children}
                </div>
            ),
            button: ({ children, className, onClick, onKeyDown, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
                <button
                    className={className}
                    onClick={onClick}
                    onKeyDown={onKeyDown}
                    {...filterMotionProps(props as Record<string, unknown>)}
                >
                    {children}
                </button>
            ),
        },
    };
});

describe("Accessibility & Keyboard Navigation Suite", () => {
    beforeEach(() => {
        setLanguage("en");
    });

    afterEach(() => {
        setLanguage(initialLanguage || "en");
    });

    it("refreshes the alert when the same wrong passcode is submitted twice", () => {
        render(<PasswordUnlock onUnlock={vi.fn()} />);
        const input = screen.getByRole("textbox");
        const submit = screen.getByRole("button", { name: "Unlock" });
        fireEvent.change(input, { target: { value: "wrong-passcode" } });
        fireEvent.click(submit);
        const first = screen.getByRole("alert");

        fireEvent.click(submit);
        expect(screen.getByRole("alert")).not.toBe(first);
        expect(input).toHaveAccessibleDescription(first.textContent);

        fireEvent.change(input, { target: { value: "another try" } });
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    describe("BalloonPopGame", () => {
        it("renders balloons as accessible buttons with proper ARIA attributes", () => {
            render(<BalloonPopGame />);
            const balloonButtons = screen.getAllByRole("button", { name: /Pop balloon/i });
            expect(balloonButtons.length).toBe(4);

            balloonButtons.forEach((btn) => {
                expect(btn).toHaveAttribute("tabindex", "0");
                expect(btn).toHaveAttribute("aria-label");
            });
        });

        it("pops balloon when Enter key is pressed", () => {
            render(<BalloonPopGame />);
            const initialBalloons = screen.getAllByRole("button", { name: /Pop balloon/i });
            expect(initialBalloons.length).toBe(4);

            fireEvent.keyDown(initialBalloons[0], { key: "Enter" });

            const remainingBalloons = screen.getAllByRole("button", { name: /Pop balloon/i });
            expect(remainingBalloons.length).toBe(3);
        });

        it("pops balloon when Space key is pressed", () => {
            render(<BalloonPopGame />);
            const balloons = screen.getAllByRole("button", { name: /Pop balloon/i });
            fireEvent.keyDown(balloons[0], { key: " " });

            const remaining = screen.getAllByRole("button", { name: /Pop balloon/i });
            expect(remaining.length).toBe(3);
        });
    });

    describe("PhotoGallery", () => {
        let config: ReturnType<typeof useBirthdayStore.getState>["config"];
        beforeEach(() => { config = useBirthdayStore.getState().config; });
        afterEach(() => { act(() => useBirthdayStore.setState({ config })); });

        it("only handles arrows within the gallery and enlarged view", () => {
            useBirthdayStore.setState({ config: {
                ...config, photos: ["/a.jpg", "/b.jpg"], photoCaptions: ["Beach", "Park"],
            } });
            render(<><textarea /><PhotoGallery /></>);

            fireEvent.keyDown(screen.getByRole("textbox"), { key: "ArrowRight" });
            expect(screen.getByText("Beach")).toBeVisible();

            const open = screen.getByRole("button", { name: /View Large/ });
            open.focus();
            fireEvent.keyDown(open, { key: "ArrowRight" });
            expect(screen.getByRole("status")).toHaveTextContent("2 / 2: Park");

            const first = screen.getByRole("button", { name: /View photo 1/ });
            act(() => first.focus());
            fireEvent.keyDown(first, { key: "ArrowRight" });
            expect(screen.getByRole("button", { name: /View photo 2/ })).toHaveFocus();
            expect(screen.getByRole("status")).toBeEmptyDOMElement();
            fireEvent.click(open);
            const dialog = within(screen.getByRole("dialog"));
            expect(dialog.getByRole("img", { name: "Park" })).toBeVisible();
            fireEvent.keyDown(dialog.getByRole("button", { name: /Close/ }), { key: "ArrowLeft" });
            expect(dialog.getByRole("img", { name: "Beach" })).toBeVisible();
        });
    });

    describe("ShareCelebrationModal", () => {
        it("shows a manual fallback without clipboard access and clears it when the link changes", async () => {
            render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
            const dialog = within(screen.getByRole("dialog"));
            fireEvent.click(dialog.getByRole("button", { name: "Copy share link" }));
            expect(await dialog.findByText(/copy it manually/i)).toHaveAttribute("role", "status");

            fireEvent.click(dialog.getByRole("tab", { name: "Customize Surprise" }));
            fireEvent.change(dialog.getByLabelText("Recipient Name"), { target: { value: "Alex" } });
            expect(dialog.getByRole("status")).toBeEmptyDOMElement();
        });

        it("changes tabs with the keyboard and labels the customization fields", () => {
            render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
            const quick = screen.getByRole("tab", { name: "Quick Share" });
            fireEvent.keyDown(quick, { key: "ArrowRight" });
            expect(screen.getByRole("tab", { selected: true })).toHaveFocus();
            const panel = within(screen.getByRole("tabpanel", { name: "Customize Surprise" }));
            expect(panel.getByRole("textbox", { name: "Recipient Name" })).toBeVisible();
            expect(panel.getByRole("textbox", { name: "Your Name (Optional)" })).toBeVisible();
            expect(panel.getByRole("combobox", { name: "Relationship" })).toBeVisible();
            expect(panel.getByRole("combobox", { name: "Language" })).toBeVisible();
        });

        it("closes when the browser cancels the dialog on Escape", () => {
            const onClose = vi.fn();
            render(<ShareCelebrationModal isOpen={true} onClose={onClose} />);

            fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
            expect(onClose).toHaveBeenCalledTimes(1);
        });

        it("renders modal dialog with aria-modal and aria-labelledby", () => {
            const onClose = vi.fn();
            render(<ShareCelebrationModal isOpen={true} onClose={onClose} />);

            const dialog = screen.getByRole("dialog");
            expect(dialog).toBeInTheDocument();
            expect(dialog).toHaveAttribute("aria-modal", "true");
            expect(dialog).toHaveAccessibleName(/Share Celebration/);
        });

        it("associates the Recipient Name label with its input", () => {
            render(<ShareCelebrationModal isOpen={true} onClose={() => {}} />);
            fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));

            const recipientInput = screen.getByPlaceholderText("e.g. Sophia, Rahul, Ananya");
            expectLabelForControl("Recipient Name", recipientInput);
        });

        it("associates the Relationship label with its select", () => {
            render(<ShareCelebrationModal isOpen={true} onClose={() => {}} />);
            fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));

            const relationshipSelect = getSelectWithOption("partner");
            expectLabelForControl("Relationship", relationshipSelect);
        });

        it("associates the Language label with its select", () => {
            render(<ShareCelebrationModal isOpen={true} onClose={() => {}} />);
            fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));

            const languageSelect = getSelectWithOption("fr");
            expectLabelForControl("Language", languageSelect);
        });

        it("associates all customization labels in French", () => {
            setLanguage("fr");
            render(<ShareCelebrationModal isOpen onClose={vi.fn()} />);
            fireEvent.keyDown(screen.getByRole("tab", { name: "Partager Maintenant" }), { key: "ArrowRight" });
            expect(screen.getByRole("tab", { name: "Créer pour Quelqu'un" })).toHaveFocus();

            expectLabelForControl("Nom du Destinataire", screen.getByPlaceholderText("e.g. Sophia, Rahul, Ananya"));
            expectLabelForControl("Relation", getSelectWithOption("partner"));
            expectLabelForControl("Langue", getSelectWithOption("fr"));
            expectLabelForControl("Votre Nom (Expéditeur)", screen.getByPlaceholderText("e.g. Alex"));
        });

        it("associates the Sender Name label with its input", () => {
            render(<ShareCelebrationModal isOpen={true} onClose={() => {}} />);
            fireEvent.click(screen.getByRole("tab", { name: /Customize Surprise/i }));

            const senderInput = screen.getByPlaceholderText("e.g. Alex");
            expectLabelForControl("Your Name (Optional)", senderInput);
        });
    });
});
