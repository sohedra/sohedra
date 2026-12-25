import { isEventTarget } from "../shared/svelte-globals.ts";
import { TreeNode } from "./elements/tree-node.ts";

export { clone as structuredClone } from "../shared/svelte-globals.ts";

/** What Svelte tests values with, to leave the page's elements as they are: `bind:this` gives nodes. */
export const EventTarget: { [Symbol.hasInstance](value: unknown): boolean } = {
	[Symbol.hasInstance]: (value) => value instanceof TreeNode || isEventTarget(value),
};
