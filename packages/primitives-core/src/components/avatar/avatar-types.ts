import type { TransitionStatus } from "../../foundation/presence/index.js";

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
