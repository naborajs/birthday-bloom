import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
    getAllValidPasswords,
    getEffectivePassword,
    validateCelebrationPassword,
} from "@/utils/password";

vi.mock("@/components/birthday/SplashScreen", () => ({ SplashScreen: () => <div>splash-phase</div> }));
vi.mock("@/components/birthday/CinematicIntro", () => ({ CinematicIntro: () => <div>intro-phase</div> }));
vi.mock("@/components/birthday/MainBirthday", () => ({ MainBirthday: () => <div>main-phase</div> }));
vi.mock("@/components/birthday/PasswordUnlock", () => ({
    PasswordUnlock: ({ onUnlock }: { onUnlock: () => void }) => <button onClick={onUnlock}>unlock-phase</button>,
}));
vi.mock("@/components/birthday/PremiumFireworks", () => ({ PremiumFireworks: () => null }));
vi.mock("@/components/birthday/EmojiCursorTrail", () => ({ EmojiCursorTrail: () => null }));
vi.mock("@/components/birthday/FloatingElements", () => ({ FloatingElements: () => null }));
vi.mock("@/components/birthday/SparkleRain", () => ({ SparkleRain: () => null }));
vi.mock("@/components/birthday/FireflyEffect", () => ({ FireflyEffect: () => null }));
vi.mock("@/components/birthday/ShootingStars", () => ({ ShootingStars: () => null }));

type Env = Record<string, string | undefined>;

// The store reads the environment and the URL once, at import time
const loadApp = async (search: string, env: Env = {}) => {
    const defaults: Env = {
        VITE_PASSWORD: "",
        VITE_PASS: "",
        VITE_PASSCODE: "",
        VITE_PASSWORD_REQUIRED: undefined,
        VITE_BIRTHDAY_DATE: "",
    };
    for (const [key, value] of Object.entries({ ...defaults, ...env })) {
        vi.stubEnv(key, value);
    }
    window.history.replaceState({}, "", `/${search}`);
    vi.resetModules();
    const { useBirthdayStore } = await import("@/features/core/store/useBirthdayStore");
    return useBirthdayStore.getState().config;
};

const renderIndex = async (search: string, env: Env = {}) => {
    await loadApp(search, env);
    const { default: Index } = await import("@/pages/Index");
    render(<Index />);
};

// Load the components once up front, so a slow first import cannot time out a test
beforeAll(async () => {
    await import("@/pages/Index");
    await vi.importActual("@/components/birthday/PasswordUnlock");
}, 60000);

const LOCKED: Env = { VITE_PASSWORD_REQUIRED: "true", VITE_PASSWORD: "sunflower" };

describe("password gate", () => {
    beforeEach(() => {
        vi.stubEnv("VITE_BIRTHDAY_DATE", "");
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllEnvs();
        window.history.replaceState({}, "", "/");
    });

    describe("phase routing", () => {
        it.each(["main", "intro", "unlock"])("opens the unlock screen for ?phase=%s when locked", async (phase) => {
            await renderIndex(`?phase=${phase}`, LOCKED);
            expect(screen.getByText("unlock-phase")).toBeInTheDocument();
            expect(screen.queryByText("main-phase")).toBeNull();
            expect(screen.queryByText("intro-phase")).toBeNull();
        });

        it("keeps the lock with ?phase=main&lock=false", async () => {
            await renderIndex("?phase=main&lock=false", LOCKED);
            expect(screen.getByText("unlock-phase")).toBeInTheDocument();
        });

        it.each(["main", "intro"])("still opens ?phase=%s directly without a lock", async (phase) => {
            await renderIndex(`?phase=${phase}`);
            expect(screen.getByText(`${phase}-phase`)).toBeInTheDocument();
        });

        it("sends the splash Skip button to the unlock screen when locked", async () => {
            await renderIndex("", LOCKED);
            fireEvent.click(screen.getByRole("button", { name: /skip/i }));
            expect(await screen.findByText("unlock-phase", {}, { timeout: 3000 })).toBeInTheDocument();
            expect(screen.queryByText("main-phase")).toBeNull();
            expect(screen.queryByRole("button", { name: /skip/i })).toBeNull();
        });

        it("lets Skip go to the celebration once unlocked", async () => {
            await renderIndex("?phase=main", LOCKED);
            fireEvent.click(screen.getByText("unlock-phase"));
            expect(await screen.findByText("intro-phase", {}, { timeout: 3000 })).toBeInTheDocument();
            fireEvent.click(screen.getByRole("button", { name: /skip/i }));
            expect(await screen.findByText("main-phase", {}, { timeout: 3000 })).toBeInTheDocument();
        });

        it("lets the splash Skip button go straight to the celebration without a lock", async () => {
            await renderIndex("");
            fireEvent.click(screen.getByRole("button", { name: /skip/i }));
            expect(await screen.findByText("main-phase", {}, { timeout: 3000 })).toBeInTheDocument();
        });
    });

    describe("URL overrides", () => {
        it.each(["false", "0", "no", "off"])("ignores ?lock=%s when the env requires a password", async (value) => {
            const config = await loadApp(`?lock=${value}`, LOCKED);
            expect(config.passwordRequired).toBe(true);
            expect(config.password).toBe("sunflower");
        });

        it("ignores ?lock=false when only VITE_PASSWORD is set", async () => {
            const config = await loadApp("?lock=false", { VITE_PASSWORD: "sunflower" });
            expect(config.passwordRequired).toBe(true);
        });

        it.each(["?password=mine", "?pass=mine", "?lock=true"])("does not let %s replace the env password", async (search) => {
            const config = await loadApp(search, LOCKED);
            expect(config.password).toBe("sunflower");
            expect(validateCelebrationPassword("mine", config)).toBe(false);
            expect(validateCelebrationPassword("1234", config)).toBe(false);
        });

        it("does not let ?password= replace a date-derived env lock", async () => {
            const config = await loadApp("?password=mine", {
                VITE_PASSWORD_REQUIRED: "true",
                VITE_BIRTHDAY_DATE: "2000-08-09T00:00:00",
            });
            expect(validateCelebrationPassword("mine", config)).toBe(false);
            expect(validateCelebrationPassword("0809", config)).toBe(true);
        });

        it("still lets the URL add its own lock when the env has none", async () => {
            const config = await loadApp("?password=mine", { VITE_PASSWORD_REQUIRED: "false" });
            expect(config.passwordRequired).toBe(true);
            expect(validateCelebrationPassword("mine", config)).toBe(true);
        });

        it("uses the birthday date for ?lock=true without a password", async () => {
            const config = await loadApp("?lock=true", { VITE_BIRTHDAY_DATE: "2000-08-09T00:00:00" });
            expect(config.passwordRequired).toBe(true);
            expect(validateCelebrationPassword("1234", config)).toBe(false);
            expect(validateCelebrationPassword("0809", config)).toBe(true);
        });

        it("ignores ?lock=true when nothing could unlock it", async () => {
            const config = await loadApp("?lock=true");
            expect(config.passwordRequired).toBe(false);
            expect(config.password).not.toBe("1234");
        });
    });

    describe("VITE_BIRTHDAY_DATE", () => {
        it("is stored as a local calendar date", async () => {
            vi.stubEnv("TZ", "America/New_York");
            const { birthdayDate } = await loadApp("", { VITE_BIRTHDAY_DATE: "2000-05-15" });
            expect(birthdayDate).toEqual(new Date(2000, 4, 15));
        });

        it("is stored as null when it is not a date", async () => {
            const { birthdayDate } = await loadApp("", { VITE_BIRTHDAY_DATE: "not a date" });
            expect(birthdayDate).toBeNull();
        });
    });

    describe("accepted passwords", () => {
        it("accepts only the custom password when one is set", () => {
            const config = { password: "sunflower", birthdayDate: "2000-08-09T00:00:00", passwordFormat: "MMDD" };
            expect(getAllValidPasswords(config)).toEqual(["sunflower"]);
            expect(validateCelebrationPassword(" SunFlower ", config)).toBe(true);
            for (const guess of ["0809", "0908", "20000809", "2000-08-09", "09/08", "2000"]) {
                expect(validateCelebrationPassword(guess, config)).toBe(false);
            }
        });

        it("does not ignore punctuation or spaces in a custom password", () => {
            const config = { password: "Sun-Flower!" };
            expect(validateCelebrationPassword("sun-flower!", config)).toBe(true);
            for (const guess of ["sunflower", "Sun Flower", "sun-flower"]) {
                expect(validateCelebrationPassword(guess, config)).toBe(false);
            }
        });

        it("accepts the birthday date formats when no custom password is set", () => {
            const config = { password: " ", birthdayDate: "2000-08-09T00:00:00" };
            for (const guess of ["0809", "0908", "20000809", "2000-08-09", "09/08", "2000"]) {
                expect(validateCelebrationPassword(guess, config)).toBe(true);
            }
        });

        it("handles an Invalid Date", () => {
            const config = { birthdayDate: new Date("not a date") };
            expect(getEffectivePassword(config)).toBe("");
            expect(getAllValidPasswords(config)).toEqual([]);
        });

        it("falls back to the raw env date when the Date is invalid", () => {
            vi.stubEnv("VITE_BIRTHDAY_DATE", "25-12-2000");
            const config = { birthdayDate: new Date("25-12-2000") };
            expect(getEffectivePassword(config)).toBe("1225");
            expect(validateCelebrationPassword("1225", config)).toBe(true);
        });
    });
});

describe("PasswordUnlock keyboard and hint", () => {
    afterEach(() => {
        cleanup();
        vi.unstubAllEnvs();
        window.history.replaceState({}, "", "/");
    });

    it.each([
        ["sunflower", "text"],
        ["0424", "numeric"],
    ])("for the custom password %s uses inputMode %s and does not suggest the birthday", async (password, inputMode) => {
        await loadApp("", { VITE_PASSWORD: password });
        const { PasswordUnlock } = await vi.importActual<typeof import("@/components/birthday/PasswordUnlock")>(
            "@/components/birthday/PasswordUnlock"
        );
        render(<PasswordUnlock onUnlock={vi.fn()} />);
        expect(screen.getByRole("textbox")).toHaveAttribute("inputmode", inputMode);
        fireEvent.click(screen.getByRole("button", { name: /hint/i }));
        expect(screen.getByText(/Hint:/)).toHaveTextContent("Enter the secret passcode!");
    });
});
