import { createPropsMerge } from "@sohedra/primitives-core/foundation/kernel";

import type { Props, PropsInput } from "./kernel-types.js";

/** Merges props with OpenTUI's names, as core's `createPropsMerge` says: `on[A-Z]` handlers chain. */
export const mergePropsN: (props: readonly PropsInput[]) => Props =
	/* @__PURE__ */ createPropsMerge<Props>({
		isHandlerName: (name) => /^on[A-Z]/.test(name),
		// OpenTUI's classes come from the binding alone, so an event is told as an object.
		isEvent: (value): value is object => typeof value === "object" && value !== null,
	});
