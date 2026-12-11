import type { Scheduler } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";
import type { AvatarStore } from "./avatar-store.svelte.js";

/** Where an avatar's image stands: none yet, loading, loaded or failed. */
export type ImageLoadingStatus = "idle" | "loading" | "loaded" | "error";

/** The state of Avatar.Root, which its `render` snippet, `class` and `style` receive. */
export interface AvatarRootState {
	/** The image loading status. */
	imageLoadingStatus: ImageLoadingStatus;
}

/** The state of Avatar.Image, which its `render` snippet, `class` and `style` receive. */
export interface AvatarImageState extends AvatarRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** Avatar.Fallback's state: the same as the root's. */
export interface AvatarFallbackState extends AvatarRootState {}

/** What an avatar reads of its image. */
export interface AvatarImageView {
	/** Where the image's load stands. */
	readonly imageLoadingStatus: ImageLoadingStatus;
}

/** The Avatar.Fallback props the store reads. */
export interface AvatarFallbackStoreProps {
	/** How long to wait before showing the fallback, in milliseconds; none when absent. */
	readonly delay: number | undefined;
}

/** What a fallback is given once, when it is built. */
export interface AvatarFallbackStoreDeps {
	/** The avatar the fallback belongs to. */
	readonly root: AvatarStore;
	/** The platform's scheduler, which times the delay. */
	readonly scheduler: Scheduler;
}

/** The Avatar.Image props the store reads. */
export interface AvatarImageStoreProps {
	/** Whether the element stays mounted and loads in place, instead of loading off-screen first. */
	readonly keepMounted: boolean | undefined;
	/** Called with each new loading status. */
	readonly onLoadingStatusChange: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the platform can load the image off-screen before it mounts the element. `true` by
	 * default. Without it the element is mounted while the image loads (it has to be, to load at
	 * all), stays once loaded, and is not mounted after an error.
	 */
	readonly preload?: boolean | undefined;
}

/** What an image is given once, when it is built. */
export interface AvatarImageStoreDeps {
	/** The avatar the image belongs to. */
	readonly root: AvatarStore;
	/** The platform's scheduler, which times the image's presence. */
	readonly scheduler: Scheduler;
}
