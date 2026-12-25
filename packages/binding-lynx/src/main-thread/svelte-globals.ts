import { isEventTarget } from "../shared/svelte-globals.ts";

export { clone as structuredClone } from "../shared/svelte-globals.ts";

/** What Svelte tests values with. The first frame has no elements to hold. */
export const EventTarget: { [Symbol.hasInstance](value: unknown): boolean } = {
	[Symbol.hasInstance]: isEventTarget,
};
