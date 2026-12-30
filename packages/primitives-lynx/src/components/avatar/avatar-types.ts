import type {
	AvatarFallbackState,
	AvatarImageState,
	AvatarRootState,
	ImageLoadingStatus,
} from "@sohedra/primitives-core/avatar";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { AvatarFallbackState, AvatarImageState, AvatarRootState, ImageLoadingStatus };

/** The props of Avatar.Root. */
export interface AvatarRootProps extends SohedraComponentProps<
	LynxElements["view"],
	AvatarRootState
> {}

/**
 * The props of Avatar.Image. Lynx loads a picture only in an element with a size, so the image takes
 * its place while it loads: lay it over the Fallback. A screen reader reads its
 * `accessibility-label`, and nothing of it until it has loaded.
 */
export interface AvatarImageProps extends SohedraComponentProps<
	LynxElements["image"],
	AvatarImageState
> {
	/** Callback fired when the loading status changes. */
	onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the image element stays mounted while it loads and after it failed.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Avatar.Fallback. */
export interface AvatarFallbackProps extends SohedraComponentProps<
	LynxElements["view"],
	AvatarFallbackState
> {
	/**
	 * How long to wait before showing the fallback. Specified in milliseconds.
	 * @default 0
	 */
	delay?: number | undefined;
}
