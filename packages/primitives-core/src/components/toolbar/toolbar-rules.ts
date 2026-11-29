// Which of a toolbar's items its navigation skips.
import type { CollectionEntry } from "../../foundation/collection/index.js";
import type { PlatformTypes } from "../../foundation/kernel/index.js";
import type { ToolbarRootItemMetadata } from "./toolbar-types.js";

/**
 * The indices the toolbar's navigation skips: items disabled and not focusable when disabled.
 * Other disabled items stay reachable.
 */
export function getSkippedIndices<T extends PlatformTypes>(
	entries: readonly CollectionEntry<T, ToolbarRootItemMetadata>[],
): number[] {
	const skipped: number[] = [];
	for (const entry of entries) {
		const metadata = entry.registration.metadata;
		if (metadata?.disabled && !metadata.focusableWhenDisabled) {
			skipped.push(entry.index);
		}
	}
	return skipped;
}
