import { createPropsMerge } from "@sohedra/primitives-core/foundation/kernel";

import type { Props, PropsInput } from "./kernel-types.js";

const merge = /* @__PURE__ */ createPropsMerge<Props>({
	// `on[a-z]`: Svelte's names for DOM events. A camelCase callback (`onOpenChange`) is a plain prop.
	isHandlerName(name) {
		const code = name.charCodeAt(2);
		return (
			name.charCodeAt(0) === 111 /* o */ &&
			name.charCodeAt(1) === 110 /* n */ &&
			code >= 97 /* a */ &&
			code <= 122 /* z */
		);
	},
	isEvent: (value): value is Event => typeof Event !== "undefined" && value instanceof Event,
});

/** Merges props with Svelte's names, as core's `createPropsMerge` says. */
export function mergeProps(...props: PropsInput[]): Props {
	return merge(props);
}

/** {@link mergeProps} over an array of sources. */
export function mergePropsN(props: readonly PropsInput[]): Props {
	return merge(props);
}
