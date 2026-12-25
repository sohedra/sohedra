// @ts-expect-error -- Svelte gives this module no types; what is used of it is typed below.
import * as internal from "svelte/internal/client";
import { createRenderer } from "svelte/renderer";

import { sohedraError } from "../shared/index.ts";
import type { TreeNode } from "./tree-node.ts";

/** A `<svelte:boundary>` as Svelte's runtime has it. */
export interface Boundary {
	readonly parent: Boundary | null;
	/** Shows the boundary's `failed` for `error`; throws it when the boundary takes none. */
	error(error: unknown): void;
}

interface Internal {
	/** The effect that runs now: while a component starts, the one of the block it is in. */
	readonly active_effect: { readonly b: Boundary | null } | null;
	/** What `<svelte:boundary>` compiles to. */
	boundary(anchor: object, props: BoundaryProps, children: Show): void;
	/** `{@render …}`; a snippet gets each argument as a function that reads it. */
	snippet(
		anchor: object,
		getSnippet: () => SnippetFunction | null,
		...args: (() => unknown)[]
	): void;
	/** `{#key …}` */
	key(anchor: object, getKey: () => unknown, show: Show): void;
	/** `{#each …}`; with flags 0, `show` gets the item itself. */
	each<Item>(
		anchor: object,
		flags: number,
		getItems: () => Item[],
		getKey: (item: Item) => unknown,
		show: (anchor: object, item: Item) => void,
	): void;
	/** `$effect.root` */
	effect_root(run: () => void): () => void;
	/** An effect of Svelte's own, which runs with the `$effect`s. */
	effect(run: () => void): void;
	/** The effect of a template: as `$effect.pre`, but it may be made anywhere. */
	render_effect(run: () => void): void;
	/** `$effect.pre` */
	user_pre_effect(run: () => void | (() => void)): void;
	/** A fragment of this renderer: a comment and an empty text, the ends of what the effect shows. */
	comment(): TreeNode;
	append(anchor: object, fragment: object): void;
	/** Around a component's code: its own context, in runes mode. */
	push(props: object, runes: boolean): void;
	pop(): void;
	rest_props(props: object, excluded: ReadonlySet<string>): object;
	/** The later of two props of one name wins. */
	spread_props(...props: (object | (() => object))[]): object;
}

/** Puts content before `anchor`. */
type Show = (anchor: object) => void;

type SnippetFunction = (anchor: object, ...args: (() => unknown)[]) => void;

interface BoundaryProps {
	onerror?: ((error: unknown) => void) | undefined;
	failed?: Show | undefined;
}

// Boundary: see the import.
const svelte = internal as Internal;

/** The nearest boundary around the code that runs now. */
export function currentBoundary(): Boundary | null {
	return svelte.active_effect?.b ?? null;
}

/**
 * Gives `error` to `boundary`, or to the next one around it that takes it. It is thrown when none
 * does, or when that is `building`.
 */
export function throwIn(
	boundary: Boundary | null,
	error: unknown,
	{ building = null }: { building?: Boundary | null } = {},
): void {
	let thrown = error;
	for (let next = boundary; next !== null && next !== building; next = next.parent) {
		try {
			next.error(thrown);
			return;
		} catch (error) {
			thrown = error;
		}
	}
	throw thrown;
}

/** Calls `run` once, when Svelte has changed the tree and runs its effects. */
export function afterUpdate(run: () => void): void {
	svelte.effect_root(() => svelte.effect(run));
}

/** Runs `children` in a boundary before `anchor`. While it has neither prop, errors go on. */
export function inBoundary(anchor: object, props: BoundaryProps, children: Show): void {
	svelte.boundary(anchor, props, children);
}

/**
 * `inBoundary` for a whole app: `onerror` gets every error, once `getOnError` gives one. When a
 * cleanup fails while a boundary takes its content away, Svelte drops the error the boundary was
 * given and throws the cleanup's. Here `onerror` gets both, while effects may still run.
 */
export function inAppBoundary(
	anchor: object,
	getOnError: () => ((error: unknown) => void) | undefined,
	children: Show,
): void {
	const props: BoundaryProps = {
		get onerror() {
			return getOnError();
		},
	};
	inBoundary(anchor, props, (inside) => {
		const boundary = currentBoundary()!;
		const handle = boundary.error.bind(boundary);
		boundary.error = (error) => {
			const onerror = getOnError();
			if (onerror === undefined) {
				handle(error);
				return;
			}
			try {
				handle(error);
			} catch (cleanupError) {
				onerror(error);
				onerror(cleanupError);
			}
		};
		children(inside);
	});
}

/** `$effect.pre`, for code that no compiler reads: `run` may return its cleanup. */
export function effectPre(run: () => void | (() => void)): void {
	svelte.user_pre_effect(run);
}

/**
 * An `$effect.pre` of its own, which runs until the function this returns is called. A cleanup may
 * make one too, where Svelte refuses `$effect.pre`.
 */
export function rootEffect(run: () => void): () => void {
	return svelte.effect_root(() => svelte.render_effect(run));
}

/**
 * Shows what `getSnippet` returns before `anchor`, and nothing for null. It stays as long as that is
 * the same function, whatever else changes.
 */
export function showSnippet(
	anchor: object,
	getSnippet: () => unknown,
	...args: (() => unknown)[]
): void {
	// Boundary: the types of a snippet hide that it is a function of an anchor.
	svelte.snippet(anchor, () => (getSnippet() ?? nothing) as SnippetFunction, ...args);
}

function nothing(): void {}

/** Shows content before `anchor`, and makes it again when `getKey` returns something else. */
export function showKeyed(anchor: object, getKey: () => unknown, show: Show): void {
	svelte.key(anchor, getKey, show);
}

/** Shows each of `getItems` before `anchor`, in order, for as long as the same object is listed. */
export function showEach<Item extends object>(
	anchor: object,
	getItems: () => Item[],
	show: (anchor: object, item: Item) => void,
): void {
	svelte.each(
		anchor,
		0,
		getItems,
		(item) => item,
		// Svelte moves an item by its marks.
		(place, item) => showBetweenMarks(place, (fragment) => show(fragment.lastChild!, item)),
	);
}

/**
 * Lets `show` put any number of blocks between two marks, then puts all of it before `anchor`. The
 * running effect moves and removes what is between them.
 */
export function showBetweenMarks(anchor: object, show: (fragment: TreeNode) => void): void {
	const fragment = svelte.comment();
	show(fragment);
	svelte.append(anchor, fragment);
}

/** Runs `body` as a component's code is run, so what it gives to `setContext` stays inside it. */
export function asComponent(props: object, body: () => void): void {
	svelte.push(props, true);
	body();
	svelte.pop();
}

/** The props of `props` that `excluded` does not name, each read when it is read. */
export function restProps(props: object, excluded: ReadonlySet<string>): object {
	return svelte.rest_props(props, excluded);
}

/** The props of both, each read when it is read; `second` wins, and may be a function that reads it. */
export function mergeProps(first: object, second: object | (() => object)): object {
	return svelte.spread_props(first, second);
}

/** Whether a component's or a snippet's function is a snippet: Svelte marks those it compiles. */
export function isSnippet(content: object): boolean {
	return Object.hasOwn(content, "__renderer");
}

/** Svelte's `createRenderer`. The one of its server build only throws, and does not say what to do. */
export const createClientRenderer: typeof createRenderer = (methods) => {
	try {
		return createRenderer(methods);
	} catch (error) {
		if (String(error).includes("custom_renderer_unavailable_on_server")) {
			throw sohedraError("svelte_server_build", {});
		}
		throw error;
	}
};
