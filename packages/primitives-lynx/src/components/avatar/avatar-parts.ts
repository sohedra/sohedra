import AvatarFallback from "./avatar-fallback.svelte";
import AvatarImage from "./avatar-image.svelte";
import AvatarRoot from "./avatar-root.svelte";
import type {
	AvatarFallbackProps,
	AvatarFallbackState,
	AvatarImageProps,
	AvatarImageState,
	AvatarRootProps,
	AvatarRootState,
} from "./avatar-types.js";

/** Displays a user's profile picture, initials, or fallback icon. Renders a `<view>` element. */
export const Root = AvatarRoot;
export declare namespace Root {
	export type Props = AvatarRootProps;
	export type State = AvatarRootState;
}

/** The image to be displayed in the avatar. Renders an `<image>` element. */
export const Image = AvatarImage;
export declare namespace Image {
	export type Props = AvatarImageProps;
	export type State = AvatarImageState;
}

/**
 * Rendered when the image fails to load or when no image is provided. Renders a `<view>` element.
 */
export const Fallback = AvatarFallback;
export declare namespace Fallback {
	export type Props = AvatarFallbackProps;
	export type State = AvatarFallbackState;
}
