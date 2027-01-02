import { describe, it, expect } from "vitest";
import {
    getGoogleDriveThumbnailUrl,
    isRealImageUrl,
    normalizeImageUrl,
    isValidVideoUrl,
    isDirectVideoFile,
} from "@/utils/mediaUtils";
import { getYouTubeEmbedUrl } from "@/lib/utils";

describe("mediaUtils", () => {
    describe("normalizeImageUrl", () => {
        it("strips wrapping single and double quotes", () => {
            expect(normalizeImageUrl('"https://example.org/photo.jpg"')).toBe("https://example.org/photo.jpg");
            expect(normalizeImageUrl("'https://example.org/photo.jpg'")).toBe("https://example.org/photo.jpg");
        });

        it("converts Google Drive sharing links to direct embeddable streams", () => {
            expect(normalizeImageUrl("https://drive.google.com/file/d/1A2B3C4D5E6F/view?usp=sharing"))
                .toBe("https://lh3.googleusercontent.com/d/1A2B3C4D5E6F");
            expect(normalizeImageUrl("https://drive.google.com/open?id=1A2B3C4D5E6F"))
                .toBe("https://lh3.googleusercontent.com/d/1A2B3C4D5E6F");
            expect(normalizeImageUrl("https://drive.google.com/uc?id=1A2B3C4D5E6F"))
                .toBe("https://lh3.googleusercontent.com/d/1A2B3C4D5E6F");
        });

        it("converts Dropbox links to direct binary streams", () => {
            expect(normalizeImageUrl("https://www.dropbox.com/s/sample123/birthday.jpg?dl=0"))
                .toBe("https://www.dropbox.com/s/sample123/birthday.jpg?raw=1");
            expect(normalizeImageUrl("https://www.dropbox.com/s/sample123/birthday.jpg"))
                .toBe("https://www.dropbox.com/s/sample123/birthday.jpg?raw=1");
        });

        it("keeps other Dropbox query parameters, the filename and the hash", () => {
            expect(normalizeImageUrl("https://www.dropbox.com/scl/fi/abc/photo.jpg?rlkey=k1&dl=0&st=s1"))
                .toBe("https://www.dropbox.com/scl/fi/abc/photo.jpg?rlkey=k1&st=s1&raw=1");
            expect(normalizeImageUrl("https://www.dropbox.com/s/abc/photo.jpg#page"))
                .toBe("https://www.dropbox.com/s/abc/photo.jpg?raw=1#page");
            expect(normalizeImageUrl("https://www.dropbox.com/s/abc/photo.jpg?dl=0#page"))
                .toBe("https://www.dropbox.com/s/abc/photo.jpg?raw=1#page");
            expect(normalizeImageUrl("https://www.dropbox.com/s/abc/dl=0.jpg?dl=0"))
                .toBe("https://www.dropbox.com/s/abc/dl=0.jpg?raw=1");
            expect(normalizeImageUrl("https://dropbox.com/s/abc/raw=1.jpg"))
                .toBe("https://dropbox.com/s/abc/raw=1.jpg?raw=1");
        });

        it("normalizes Dropbox links without a protocol", () => {
            expect(normalizeImageUrl("//www.dropbox.com/s/abc/photo.jpg?dl=0"))
                .toBe("https://www.dropbox.com/s/abc/photo.jpg?raw=1");
        });

        it("leaves Dropbox links that already point at the file as they are", () => {
            for (const url of [
                "https://www.dropbox.com/s/abc/photo.jpg?dl=1",
                "https://www.dropbox.com/s/abc/photo.jpg?raw=1",
            ]) expect(normalizeImageUrl(url)).toBe(url);
        });

        it("does not rewrite URLs that only mention dropbox.com", () => {
            for (const url of [
                "https://notdropbox.com/photo.jpg?dl=0",
                "https://dropbox.com.example.org/photo.jpg?dl=0",
                "https://cdn.example.org/dropbox.com/photo.jpg?dl=0",
                "https://cdn.example.org/photo.jpg?from=dropbox.com/&dl=0",
            ]) expect(normalizeImageUrl(url)).toBe(url);
        });

        it("converts Imgur page URLs to direct image URLs", () => {
            expect(normalizeImageUrl("https://imgur.com/AbCdEfG"))
                .toBe("https://i.imgur.com/AbCdEfG.jpg");
        });

        it("converts Postimages viewer links to direct stream URLs", () => {
            expect(normalizeImageUrl("https://postimg.cc/nX1YHsX8"))
                .toBe("https://i.postimg.cc/nX1YHsX8/image.jpg");
            expect(normalizeImageUrl("https://postimages.org/xXPy0kc4"))
                .toBe("https://i.postimg.cc/xXPy0kc4/image.jpg");
        });

        it("safely handles null, undefined, and empty strings", () => {
            expect(normalizeImageUrl("")).toBe("");
            expect(normalizeImageUrl(null)).toBe("");
            expect(normalizeImageUrl(undefined)).toBe("");
        });
    });

    describe("getGoogleDriveThumbnailUrl", () => {
        it("builds a thumbnail URL of the given size for a normalized Google Drive image", () => {
            const src = normalizeImageUrl("https://drive.google.com/file/d/1A2B-3C4D_5E6F/view?usp=sharing");
            expect(getGoogleDriveThumbnailUrl(src, 400))
                .toBe("https://drive.google.com/thumbnail?id=1A2B-3C4D_5E6F&sz=w400");
            expect(getGoogleDriveThumbnailUrl(src, 1600))
                .toBe("https://drive.google.com/thumbnail?id=1A2B-3C4D_5E6F&sz=w1600");
        });

        it("returns null for other URLs, including a thumbnail that already failed", () => {
            expect(getGoogleDriveThumbnailUrl("https://images.unsplash.com/photo-1513151233558", 400)).toBeNull();
            expect(getGoogleDriveThumbnailUrl("/assets/photos/celebrant.png", 400)).toBeNull();
            expect(getGoogleDriveThumbnailUrl("", 400)).toBeNull();
            expect(getGoogleDriveThumbnailUrl("https://drive.google.com/thumbnail?id=1A2B3C&sz=w400", 400)).toBeNull();
        });
    });

    describe("isRealImageUrl", () => {
        it("identifies genuine image URLs including Unsplash, Cloudinary, and Google Drive", () => {
            expect(isRealImageUrl("https://res.cloudinary.com/demo/photo.jpg")).toBe(true);
            expect(isRealImageUrl("/assets/photos/celebrant.png")).toBe(true);
            expect(isRealImageUrl("data:image/png;base64,iVBORw0KGgoAAAANSUhEUg")).toBe(true);
            expect(isRealImageUrl("https://images.unsplash.com/photo-1513151233558-d860c5398176")).toBe(true);
            expect(isRealImageUrl("https://picsum.photos/200/300")).toBe(true);
            expect(isRealImageUrl("https://drive.google.com/file/d/1A2B3C4D5E6F/view?usp=sharing")).toBe(true);
        });

        it("filters out fake placeholder domains and empty image sources", () => {
            expect(isRealImageUrl("https://example.com/demo.jpg")).toBe(false);
            expect(isRealImageUrl("https://via.placeholder.com/150")).toBe(false);
            expect(isRealImageUrl("")).toBe(false);
            expect(isRealImageUrl(null)).toBe(false);
            expect(isRealImageUrl(undefined)).toBe(false);
            expect(isRealImageUrl("null")).toBe(false);
        });
    });

    describe("isDirectVideoFile", () => {
        it("identifies direct video file paths", () => {
            expect(isDirectVideoFile("https://cdn.example.org/birthday.mp4")).toBe(true);
            expect(isDirectVideoFile("https://cdn.example.org/birthday.webm?token=123")).toBe(true);
        });

        it("rejects non-video extensions", () => {
            expect(isDirectVideoFile("https://cdn.example.org/birthday.mp3")).toBe(false);
            expect(isDirectVideoFile("https://cdn.example.org/photo.jpg")).toBe(false);
        });
    });

    describe("isValidVideoUrl", () => {
        it("validates YouTube formats", () => {
            expect(isValidVideoUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(true);
            expect(isValidVideoUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(true);
            expect(isValidVideoUrl("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe(true);
            expect(isValidVideoUrl("https://youtube.com/shorts/dQw4w9WgXcQ")).toBe(true);
        });

        it("validates direct mp4 streams", () => {
            expect(isValidVideoUrl("https://storage.googleapis.com/test/video.mp4")).toBe(true);
        });

        it("rejects dummy, local route numbers, and placeholders", () => {
            expect(isValidVideoUrl("0")).toBe(false);
            expect(isValidVideoUrl("/0")).toBe(false);
            expect(isValidVideoUrl("null")).toBe(false);
            expect(isValidVideoUrl("undefined")).toBe(false);
            expect(isValidVideoUrl("https://example.com/video")).toBe(false);
            expect(isValidVideoUrl("")).toBe(false);
            expect(isValidVideoUrl(null)).toBe(false);
        });
    });

    describe("getYouTubeEmbedUrl integration", () => {
        it("transforms watch URL to embed URL", () => {
            expect(getYouTubeEmbedUrl("https://www.youtube.com/watch?v=abc123XYZ")).toBe(
                "https://www.youtube.com/embed/abc123XYZ"
            );
        });

        it("transforms youtu.be short URL to embed URL", () => {
            expect(getYouTubeEmbedUrl("https://youtu.be/abc123XYZ?t=10")).toBe(
                "https://www.youtube.com/embed/abc123XYZ"
            );
        });

        it("preserves non-YouTube direct video URLs", () => {
            expect(getYouTubeEmbedUrl("https://cdn.example.com/party.mp4")).toBe(
                "https://cdn.example.com/party.mp4"
            );
        });
    });
});
