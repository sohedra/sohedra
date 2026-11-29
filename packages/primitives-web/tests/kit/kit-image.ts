// Images a test controls: stand-ins for `window.Image`, the detached image a part preloads its
// source with (each restored when the test ends), and a source the browser decodes at once.
import { onTestFinished } from "vitest";

/** What a part reads and sets on a preloading image. */
export type MockImage = {
	complete: boolean;
	naturalWidth: number;
	onload: (() => void) | null;
	onerror: (() => void) | null;
	referrerPolicy: string;
	crossOrigin: string | null;
	sizes: string;
	src: string;
	srcset: string;
};

/** Where a stand-in image's load stands, by source. */
export type ImageStatus = "idle" | "loading" | "loaded" | "error";

/** A 1×1 transparent PNG. */
export const TRANSPARENT_IMAGE_DATA_URI =
	"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** Puts `window.Image` back when the test ends, or earlier through the returned function. */
function replaceImage(stand: typeof window.Image): () => void {
	const original = window.Image;
	window.Image = stand;
	let restored = false;
	const restore = () => {
		if (!restored) {
			restored = true;
			window.Image = original;
		}
	};
	onTestFinished(restore);
	return restore;
}

/**
 * Replaces `window.Image` with images the test settles through `onload` and `onerror`, kept in
 * `images`. With `completeOnSet`, setting a source marks the image complete at once, as a cached
 * image is, with `naturalWidth` (0 for a broken one).
 */
export function mockImageLoading({ completeOnSet = false, naturalWidth = 100 } = {}): {
	images: MockImage[];
	restore: () => void;
} {
	const images: MockImage[] = [];
	const restore = replaceImage(function MockImage() {
		let srcValue = "";
		let srcSetValue = "";
		const image: MockImage = {
			complete: false,
			naturalWidth: 0,
			onload: null,
			onerror: null,
			referrerPolicy: "",
			crossOrigin: null,
			sizes: "",
			get src() {
				return srcValue;
			},
			set src(value: string) {
				srcValue = value;
				if (completeOnSet) {
					image.complete = true;
					image.naturalWidth = naturalWidth;
				}
			},
			get srcset() {
				return srcSetValue;
			},
			set srcset(value: string) {
				srcSetValue = value;
				if (completeOnSet) {
					image.complete = true;
					image.naturalWidth = naturalWidth;
				}
			},
		};
		images.push(image);
		return image;
	} as unknown as typeof window.Image);
	return { images, restore };
}

/**
 * Replaces `window.Image` with images that settle at once as `getStatus` says for their source:
 * `loaded` and `error` complete on set, `idle` and `loading` never settle.
 */
export function mockLoadingStatus(getStatus: (src: string | undefined) => ImageStatus): () => void {
	return replaceImage(function StatusImage() {
		const image = {
			complete: false,
			naturalWidth: 0,
			onload: null,
			onerror: null,
			referrerPolicy: "",
			crossOrigin: null as string | null,
			sizes: "",
			srcset: "",
			get src() {
				return "";
			},
			set src(value: string) {
				const status = getStatus(value || undefined);
				image.complete = status === "loaded" || status === "error";
				image.naturalWidth = status === "loaded" ? 1 : 0;
			},
		};
		return image;
	} as unknown as typeof window.Image);
}

/** Loads `src` with a real image, so the browser has it decoded and cached. */
export function preloadImage(src: string): Promise<void> {
	return new Promise<void>((resolve, reject) => {
		const image = new window.Image();
		image.onload = () => resolve();
		image.onerror = () => reject(new Error(`Failed to preload ${src}`));
		image.src = src;
	});
}
