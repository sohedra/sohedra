// Avatar's styling hooks on Lynx: the classes Avatar.Image renders, and how state maps
// to them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type { AvatarImageState, AvatarRootState } from "./avatar-types.js";

/** The classes Avatar.Image renders. */
export const AvatarImageClasses = {
	/** Present while the image is loading. */
	loading: "ui-loading",
	/** Present when the image failed to load. */
	error: "ui-error",
	/** Present when the image begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the image is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** The loading status renders no class. */
export const avatarStateMapping: StateAttributesMapping<AvatarRootState> = {
	imageLoadingStatus: () => null,
};

/** Avatar.Image: no status attribute, and its transition status. */
export const avatarImageStateMapping: StateAttributesMapping<AvatarImageState> = {
	...avatarStateMapping,
	...transitionStatusMapping,
};
