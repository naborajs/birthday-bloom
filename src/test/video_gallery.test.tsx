import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FinalSurprise } from "@/components/birthday/FinalSurprise";
import { VideoGallery } from "@/components/birthday/VideoGallery";
import { useBirthdayStore } from "@/features/core/store/useBirthdayStore";
import { isDirectVideoFile, isValidVideoUrl } from "@/utils/mediaUtils";

vi.mock("framer-motion", () => ({
    motion: {
        div: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
    },
}));

const initialConfig = useBirthdayStore.getState().config;
const mp4 = "https://media.example.org/memory.MP4?token=123#t=2";
const webm = "https://media.example.org/memory.WEBM";
const youtube = "https://www.youtube.com/watch?v=abc123XYZ";

const setVideos = (videos: string[], language = "en") => {
    act(() => useBirthdayStore.setState((state) => ({
        config: { ...state.config, videos, language },
    })));
};

afterEach(() => {
    act(() => useBirthdayStore.setState({ config: initialConfig }));
});

describe("VideoGallery", () => {
    it("uses the URL pathname for direct media detection", () => {
        for (const url of [mp4, webm, "/assets/memory.ogg#t=1", "https://media.example.org/clip.WEBM?q=x"]) {
            expect(isDirectVideoFile(url)).toBe(true);
            expect(isValidVideoUrl(url)).toBe(true);
        }
        expect(isDirectVideoFile("https://media.example.org/watch?file=clip.mp4")).toBe(false);
        expect(isDirectVideoFile("https://media.example.org/watch#clip.webm")).toBe(false);
        expect(isDirectVideoFile("javascript:clip.mp4")).toBe(false);
    });

    it("renders uppercase media with native controls and retains YouTube embeds", () => {
        setVideos([mp4, webm, youtube]);
        const { container } = render(<VideoGallery />);
        const videos = container.querySelectorAll("video");
        expect(videos).toHaveLength(2);
        expect(videos[0]).toHaveAttribute("src", mp4);
        expect(videos[1]).toHaveAttribute("src", webm);
        expect(videos[0]).toHaveAttribute("controls");
        expect(videos[0]).toHaveAttribute("poster", "/icon-512x512.png");
        expect(screen.getByTitle("Video memory 3")).toHaveAttribute("src", "https://www.youtube.com/embed/abc123XYZ");
    });

    it("renders supplied captions and poster without advertising nonexistent captions", () => {
        setVideos([mp4, webm]);
        const { container } = render(<VideoGallery poster="/poster.jpg" captionTracks={{
            [mp4]: { src: "/captions.vtt", srcLang: "en", label: "English" },
        }} />);
        const videos = container.querySelectorAll("video");
        expect(videos[0]).toHaveAttribute("poster", "/poster.jpg");
        const track = videos[0].querySelector("track");
        expect(track).toHaveAttribute("kind", "captions");
        expect(track).toHaveAttribute("src", "/captions.vtt");
        expect(track).toHaveAttribute("srclang", "en");
        expect(track).toHaveAttribute("label", "English");
        expect(videos[1].querySelector("track")).toBeNull();
    });

    it("opts into caption CORS without changing the default", () => {
        setVideos([mp4]);
        const { container, rerender } = render(<VideoGallery />);
        expect(container.querySelector("video")).not.toHaveAttribute("crossorigin");
        rerender(<VideoGallery crossOrigin="anonymous" captionTracks={{
            [mp4]: { src: "https://captions.example.org/english.vtt", srcLang: "en", label: "English" },
        }} />);
        expect(container.querySelector("video")).toHaveAttribute("crossorigin", "anonymous");
        expect(container.querySelector("track")).toHaveAttribute("src", "https://captions.example.org/english.vtt");
        rerender(<VideoGallery crossOrigin="use-credentials" />);
        expect(container.querySelector("video")).toHaveAttribute("crossorigin", "use-credentials");
    });

    it("uses native playback for query-based media and unknown hosts rather than framing them", () => {
        const queryMedia = "https://media.example.org/download?file=clip.mp4";
        const unknown = "https://media.example.org/view";
        const spoofed = "https://notyoutube.example.org/youtube.com/watch?v=abc123XYZ";
        const vimeo = "https://player.vimeo.com/video/12345";
        setVideos([queryMedia, unknown, spoofed, vimeo, youtube]);
        const { container } = render(<VideoGallery />);
        expect([...container.querySelectorAll("video")].map(video => video.getAttribute("src"))).toEqual([queryMedia, unknown, spoofed]);
        expect([...container.querySelectorAll("iframe")].map(frame => frame.getAttribute("src"))).toEqual([vimeo, "https://www.youtube.com/embed/abc123XYZ"]);
        fireEvent.error(container.querySelector("video")!);
        expect(screen.getByRole("status")).toHaveTextContent("Unable to play this video right now.");
    });

    it("keeps privacy-enhanced embeds and query-based local or provider downloads", () => {
        const privacy = "https://www.youtube-nocookie.com/embed/abc123XYZ?rel=0";
        const local = "/download?file=clip.mp4";
        const vimeoDownload = "https://vimeo.com/download?file=clip.mp4";
        const invalid = "javascript:youtube.com/watch?v=abc123XYZ";
        setVideos([privacy, local, vimeoDownload, invalid]);
        const { container } = render(<VideoGallery />);
        expect([...container.querySelectorAll("iframe")].map(frame => frame.getAttribute("src"))).toEqual([privacy]);
        expect([...container.querySelectorAll("video")].map(video => video.getAttribute("src"))).toEqual([local, vimeoDownload]);
    });

    it("uses the same embed routing in the final surprise", () => {
        const local = "/assets/memory.mp4";
        const setFinal = (finalVideoUrl: string) => act(() => useBirthdayStore.setState(state => ({
            config: { ...state.config, finalVideoUrl },
        })));
        setFinal(local);
        const { container } = render(<FinalSurprise />);
        expect(container.querySelector("iframe")).toBeNull();
        expect(container.querySelector("video")).toHaveAttribute("src", local);
        setFinal("https://www.youtube-nocookie.com/embed/abc123XYZ?rel=0");
        expect(container.querySelector("video")).toBeNull();
        expect(new URL(screen.getByTitle("Final Surprise Video").getAttribute("src")!).hostname).toBe("www.youtube-nocookie.com");
    });

    it("announces a failed video in the selected locale without hiding other or replacement videos", () => {
        setVideos([mp4, webm], "fr");
        const { container } = render(<VideoGallery />);
        fireEvent.error(container.querySelectorAll("video")[0]);
        expect(screen.getByRole("status")).toHaveTextContent("Impossible de lire cette vidéo pour le moment.");
        expect(container.querySelectorAll("video")).toHaveLength(1);
        expect(container.querySelector("video")).toHaveAttribute("src", webm);

        setVideos([webm], "fr");
        expect(screen.queryByRole("status")).not.toBeInTheDocument();
        expect(container.querySelector("video")).toHaveAttribute("src", webm);
    });
});
