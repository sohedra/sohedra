import { createPropsMerge } from "@sohedra/primitives-core/foundation/kernel";

import type { Props, PropsInput } from "./kernel-types.js";

/**
 * Merges props with the binding's names, as core's `createPropsMerge` says: `ontap`, `oncatchtap`
 * and the like chain. A `main-thread:` prop doesn't: the background can't call its function, so the
 * last one wins.
 */
export const mergePropsN: (props: readonly PropsInput[]) => Props =
	/* @__PURE__ */ createPropsMerge<Props>({
		// By character code: a merge asks it of every prop, and a phone's engine has no JIT.
		isHandlerName(name) {
			const code = name.charCodeAt(2);
			return (
				name.charCodeAt(0) === 111 /* o */ &&
				name.charCodeAt(1) === 110 /* n */ &&
				code >= 97 /* a */ &&
				code <= 122 /* z */
			);
		},
		// Lynx's events are plain objects.
		isEvent: (value): value is object => typeof value === "object" && value !== null,
	});
