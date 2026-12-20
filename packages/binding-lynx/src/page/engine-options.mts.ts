import type { FlushOptions } from "../common/lynx/mts/element-functions.mts.ts";
import type { Patch } from "./messages.ts";

/** A patch flushes with `triggerDataUpdated` when it shows the page's new data. */
export function flushOptions(patch: Patch): FlushOptions {
	if (patch.dataUpdated === true) return { triggerDataUpdated: true };
	return {};
}

/** The options of an `__UpdatePage` event; the host may send none. */
export function updatePageOptions([, options]: readonly [data: unknown, options: unknown]): object {
	if (typeof options !== "object" || options === null) return {};
	return options;
}
