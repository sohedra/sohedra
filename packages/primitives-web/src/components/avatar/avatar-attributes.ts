// Avatar's styling hooks on the web: the data attributes Avatar.Image renders, and how state maps
// to them.
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";
import type { AvatarImageState, AvatarRootState } from "./avatar-types.js";

/** The data attributes Avatar.Image renders. */
export const AvatarImageDataAttributes = {
	/** Present while the image is loading. */
	loading: "data-loading",
	/** Present when the image failed to load. */
	error: "data-error",
	/** Present when the image begins animating in. */
	startingStyle: TransitionStatusDataAttributes.startingStyle,
	/** Present when the image is animating out. */
	endingStyle: TransitionStatusDataAttributes.endingStyle,
} as const;

/** The loading status renders no data attribute. */
export const avatarStateMapping: StateAttributesMapping<AvatarRootState> = {
	imageLoadingStatus: () => null,
};

/** Avatar.Image: no status attribute, and its transition status. */
export const avatarImageStateMapping: StateAttributesMapping<AvatarImageState> = {
	...avatarStateMapping,
	...transitionStatusMapping,
};
