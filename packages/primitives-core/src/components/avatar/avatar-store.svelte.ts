import { ClaimedValue } from "../../foundation/kernel/index.js";
import type { AvatarRootState, ImageLoadingStatus } from "./avatar-types.js";

/** What an avatar reads of its image. */
export interface AvatarImageView {
	/** Where the image's load stands. */
	readonly imageLoadingStatus: ImageLoadingStatus;
}

/** An avatar's image loading status, which its parts render. */
export class AvatarStore {
	// 2. Owned objects
	/** The image the avatar shows, claimed by Avatar.Image while it is mounted. */
	readonly image: ClaimedValue<AvatarImageView> = new ClaimedValue<AvatarImageView>();

	// 3. Public state
	/** The status the image reports; `'idle'` while there is no image. */
	readonly imageLoadingStatus: ImageLoadingStatus = $derived(
		this.image.current?.imageLoadingStatus ?? "idle",
	);
	/** The state every part renders. */
	readonly state: AvatarRootState = $derived({ imageLoadingStatus: this.imageLoadingStatus });
}
