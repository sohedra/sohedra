import type {
	AvatarFallbackState,
	AvatarImageState,
	AvatarRootState,
	ImageLoadingStatus,
} from "@sohedra/primitives-core/avatar";
import type { OpenTUIElements } from "@sohedra/svelte-opentui/elements";

import type { SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { AvatarFallbackState, AvatarImageState, AvatarRootState, ImageLoadingStatus };

/** The props of Avatar.Root. */
export interface AvatarRootProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	AvatarRootState
> {}

/**
 * The props of Avatar.Image. Its picture is `source`, a path, an address or bytes. It takes no room
 * until it has loaded, unless it is kept mounted.
 */
export interface AvatarImageProps extends SohedraComponentProps<
	OpenTUIElements["image"],
	AvatarImageState
> {
	/** Callback fired when the loading status changes. */
	onLoadingStatusChange?: ((status: ImageLoadingStatus) => void) | undefined;
	/**
	 * Whether the image element stays mounted and takes its room while it loads and after it failed.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Avatar.Fallback. */
export interface AvatarFallbackProps extends SohedraComponentProps<
	OpenTUIElements["box"],
	AvatarFallbackState
> {
	/**
	 * How long to wait before showing the fallback. Specified in milliseconds.
	 * @default 0
	 */
	delay?: number | undefined;
}
