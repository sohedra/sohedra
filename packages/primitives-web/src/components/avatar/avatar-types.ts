import type {
	AvatarFallbackState,
	AvatarImageState,
	AvatarRootState,
	ImageLoadingStatus,
} from "@sohedra/primitives-core/avatar";
import type { HTMLAttributes, HTMLImgAttributes } from "svelte/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { AvatarFallbackState, AvatarImageState, AvatarRootState, ImageLoadingStatus };

/** The props of Avatar.Root. */
export interface AvatarRootProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	AvatarRootState,
	HTMLSpanElement
> {}

/** The props of Avatar.Image. */
export interface AvatarImageProps extends SohedraComponentProps<
	HTMLImgAttributes,
	AvatarImageState,
	HTMLImageElement
> {
	/** Callback fired when the loading status changes. */
	onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the image element stays mounted and loads in place instead of being preloaded.
	 * Supports `loading="lazy"` and optimized image components.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Avatar.Fallback. */
export interface AvatarFallbackProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	AvatarFallbackState,
	HTMLSpanElement
> {
	/**
	 * How long to wait before showing the fallback. Specified in milliseconds.
	 * @default 0
	 */
	delay?: number | undefined;
}
