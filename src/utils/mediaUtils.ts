const parseDropboxUrl = (url: string): URL | null => {
    try {
        const parsed = new URL(url.replace(/^\/\//, "https://"));
        return /^(?:.+\.)?dropbox\.com$/.test(parsed.hostname) ? parsed : null;
    } catch {
        return null; // Local paths and other values that are not absolute URLs
    }
};

/**
 * Normalizes user-provided image URLs (e.g. from environment variables, URL query parameters, or configs).
 * - Strips enclosing quotes (single/double) and unescapes slashes.
 * - Converts Google Drive view/open links into directly embeddable image streams (lh3.googleusercontent.com).
 * - Converts Dropbox links to raw=1 for direct binary streaming.
 * - Converts Imgur page links to direct image links.
 * - Preserves data URLs, local relative paths, Cloudinary, Unsplash, and standard HTTPS/HTTP endpoints.
 */
export const normalizeImageUrl = (url?: string | null): string => {
    if (!url || typeof url !== "string") return "";
    let trimmed = url.trim();
    // Strip wrapping quotes
    trimmed = trimmed.replace(/^["']|["']$/g, "").trim();
    if (!trimmed) return "";

    // Unescape backslashes if escaped (e.g. https:\/\/...)
    trimmed = trimmed.replace(/\\\//g, "/");

    // 1. Google Drive Links:
    // Formats:
    // https://drive.google.com/file/d/FILE_ID/view?usp=sharing
    // https://drive.google.com/open?id=FILE_ID
    // https://drive.google.com/uc?id=FILE_ID
    const gDriveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    const gDriveIdMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/i);
    const gDriveId = gDriveFileMatch?.[1] || gDriveIdMatch?.[1];
    if (gDriveId) {
        return `https://lh3.googleusercontent.com/d/${gDriveId}`;
    }

    // 2. Dropbox Links:
    // Ask for raw=1 so Dropbox returns direct image bytes instead of its HTML preview page
    const dropboxUrl = parseDropboxUrl(trimmed);
    if (dropboxUrl) {
        const { searchParams } = dropboxUrl;
        // These already point at the file itself
        if (searchParams.get("raw") === "1" || searchParams.get("dl") === "1") return trimmed;
        searchParams.delete("dl");
        searchParams.set("raw", "1");
        return dropboxUrl.toString();
    }

    // 3. Imgur Page Links:
    // https://imgur.com/ABC -> https://i.imgur.com/ABC.jpg
    const imgurMatch = trimmed.match(/^https?:\/\/(?:www\.)?imgur\.com\/([a-zA-Z0-9]{5,8})$/i);
    if (imgurMatch?.[1]) {
        return `https://i.imgur.com/${imgurMatch[1]}.jpg`;
    }

    // 4. Postimages Viewer Links (postimg.cc / postimages.org):
    // Viewer link: https://postimg.cc/nX1YHsX8
    // Direct stream: https://i.postimg.cc/nX1YHsX8/image.jpg
    const postimgMatch = trimmed.match(/^https?:\/\/(?:www\.)?(?:postimg\.cc|postimages\.org)\/([a-zA-Z0-9]+)\/?$/i);
    if (postimgMatch?.[1]) {
        return `https://i.postimg.cc/${postimgMatch[1]}/image.jpg`;
    }

    return trimmed;
};

/**
 * Returns the Google Drive thumbnail URL for an lh3.googleusercontent.com/d/ image, or null for any other URL.
 * Used as a fallback when the direct image does not load.
 */
export const getGoogleDriveThumbnailUrl = (src: string, size: number): string | null => {
    const id = src.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/)?.[1];
    return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${size}` : null;
};

/**
 * Checks if an image URL looks like a genuine, loadable photo
 * and not an empty string, null, undefined, or obvious fake placeholder domain.
 */
export const isRealImageUrl = (url?: string | null): boolean => {
    if (!url || typeof url !== "string") return false;
    const normalized = normalizeImageUrl(url);
    if (!normalized) return false;
    const lower = normalized.toLowerCase();
    if (lower === "null" || lower === "undefined" || lower === "false" || lower === "none" || lower === "0") {
        return false;
    }
    // Block obvious dummy placeholder domains
    if (lower.includes("example.com")) return false;
    if (lower.includes("via.placeholder.com") || lower.includes("dummyimage.com") || lower.includes("placehold.co")) {
        return false;
    }
    // Allow data URIs and local paths
    if (lower.startsWith("data:image/") || lower.startsWith("/") || lower.startsWith("./") || lower.startsWith("../")) {
        return true;
    }
    try {
        const parsed = new URL(normalized);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
};

/**
 * Checks whether a given URL points directly to an HTML5 video file (.mp4, .webm, etc.).
 */
export const isDirectVideoFile = (url?: string | null): boolean => {
    if (!url || typeof url !== "string") return false;
    try {
        // A base also permits local media paths; only inspect the pathname,
        // never the query or fragment (which can contain arbitrary filenames).
        const parsed = new URL(url.trim(), "https://local.invalid");
        return (parsed.protocol === "http:" || parsed.protocol === "https:") &&
            /\.(mp4|webm|ogg)$/i.test(parsed.pathname);
    } catch {
        return false;
    }
};

// Query-based downloads may not have a video extension in their pathname.
const hasVideoFileQuery = (parsed: URL): boolean =>
    Array.from(parsed.searchParams.values()).some(value => /\.(mp4|webm|ogg)$/i.test(value));

/**
 * Returns a canonical iframe URL for a recognized video player only.
 * Direct files, downloads and unrecognized URLs remain native media.
 */
export const getVideoEmbedUrl = (url: string): string | null => {
    if (isDirectVideoFile(url)) return null;
    try {
        const trimmed = url.trim();
        const input = trimmed.startsWith("//")
            ? `https:${trimmed}`
            : /^(?:www\.|m\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(trimmed)
                ? `https://${trimmed}` : trimmed;
        const parsed = new URL(input);
        if (!["https:", "http:"].includes(parsed.protocol)) return null;
        const { hostname, pathname, searchParams } = parsed;
        if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "www.youtu.be"].includes(hostname)) {
            const id = ["youtu.be", "www.youtu.be"].includes(hostname)
                ? pathname.match(/^\/([\w-]+)\/?$/)?.[1]
                : pathname === "/watch" ? searchParams.get("v")
                    : pathname.match(/^\/(?:embed|shorts|v|live)\/([\w-]+)\/?$/)?.[1];
            return id && /^[\w-]+$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
        }
        if (["www.youtube-nocookie.com", "youtube-nocookie.com"].includes(hostname)) {
            const id = pathname.match(/^\/embed\/([\w-]+)\/?$/)?.[1];
            return id ? `https://www.youtube-nocookie.com/embed/${id}${parsed.search}` : null;
        }
        if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(hostname)) {
            const match = hostname === "player.vimeo.com"
                ? pathname.match(/^\/video\/(\d+)\/?$/)
                : pathname.match(/^\/(\d+)(?:\/([\w-]+))?\/?$/);
            const id = match?.[1];
            const privacyHash = hostname === "player.vimeo.com" ? undefined : match?.[2];
            if (!id) return null;
            if (privacyHash) searchParams.set("h", privacyHash);
            const query = searchParams.toString();
            return `https://player.vimeo.com/video/${id}${query ? `?${query}` : ""}`;
        }
        if (hasVideoFileQuery(parsed)) return null;
    } catch { /* Not an absolute supported player URL. */ }
    return null;
};

/**
 * Validates whether a given URL is a valid, supported video link
 * (YouTube embed/watch/shorts/youtu.be or direct HTML5 video stream).
 * Filters out dummy numbers, placeholders, and null strings.
 */
export const isValidVideoUrl = (url?: string | null): boolean => {
    if (!url || typeof url !== "string") return false;
    const trimmed = url.trim();
    if (
        !trimmed ||
        trimmed === "0" ||
        trimmed === "null" ||
        trimmed === "undefined" ||
        trimmed === "false"
    ) {
        return false;
    }

    // Exclude invalid short paths like "/0" or "/2" that trigger local 404 routes
    if (/^\/?[0-9]+$/.test(trimmed)) return false;
    if (trimmed.includes("example.com") || trimmed.includes("placeholder")) return false;

    if (getVideoEmbedUrl(trimmed) || isDirectVideoFile(trimmed)) return true;

    try {
        const parsed = new URL(trimmed, "https://local.invalid");
        if (!["http:", "https:"].includes(parsed.protocol)) return false;
        return /^https?:\/\//i.test(trimmed) || hasVideoFileQuery(parsed);
    } catch {
        return false;
    }
};
