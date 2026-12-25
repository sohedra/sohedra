import { sohedraError } from "../shared/index.ts";

/**
 * How Svelte ends a component compiled with `hmr`, which this file changes: Svelte shows a new
 * version as it is, and one that throws would end the app.
 *
 * @workaround hot-reload-footer kind=svelte-internal delete-when="Svelte goes back to the version before when a new one throws, and lets a host name its own accept function"
 */
const CONDITION = "if (import.meta.hot) {";
const WRAP = "$.hmr(";
const ACCEPT = "import.meta.hot.accept(";
const UPDATE = "[$.HMR].update(module.default)";

/** A component's function, as Svelte calls it. */
type Start = (anchor: unknown, props: unknown) => unknown;

/** What Svelte keeps of one version of a component. */
interface Version {
	readonly fn: Start;
	/** The state that holds the version on the screen: one for all versions of a component. */
	readonly current: object;
	/** Shows the component of another version's module in place of the one on the screen. */
	update(next: Component): void;
}

type Component = Start & { readonly [hmr: symbol]: Version };

/** What is used here of `svelte/internal/client`, which has no types: the module the app has. */
interface SvelteClient {
	readonly HMR: symbol;
	boundary(
		anchor: unknown,
		props: { onerror?: ((error: unknown) => void) | undefined },
		children: (anchor: unknown) => void,
	): void;
	comment(): unknown;
	first_child(fragment: unknown): unknown;
	append(anchor: unknown, fragment: unknown): void;
	tick(): Promise<void>;
	settled(): Promise<void>;
}

/** What takes the errors of a new version while it starts, by the version's function. */
const startErrors = new WeakMap<Start, (error: unknown) => void>();
/** The last version of each component that started, by the state all its versions share. */
const lastStarted = new WeakMap<object, Component>();

/**
 * The code of a component compiled with `hmr`, whose new version is taken back when it throws while
 * it starts. `host` has the condition and the call that accept a new version, where they are not
 * those of Vite.
 */
export function withSwap(code: string, host?: { condition: string; accept: string }): string {
	const start = code.lastIndexOf(CONDITION);
	const footer = code.slice(start);
	const missing = [CONDITION, WRAP, ACCEPT, UPDATE].find((part) => !footer.includes(part));
	if (missing !== undefined) throw sohedraError("hot_reload_code", { missing });
	const [, component] = footer.slice(footer.indexOf(WRAP)).split(/[()]/);
	const ownFooter = footer
		.replace(`${WRAP}${component})`, () => `$.hmr($$guardStart(${component}, $))`)
		.replace(
			`${component}${UPDATE}`,
			() => `return $$swapVersion(${component}, module.default, { ...$, settled: $$settled })`,
		)
		.replace(CONDITION, () => host?.condition ?? CONDITION)
		.replace(ACCEPT, () => host?.accept ?? ACCEPT);
	// An import is hoisted from anywhere: at the end it moves no line of the source map.
	const imports = [
		'import { settled as $$settled } from "svelte";',
		`import { guardStart as $$guardStart, swapVersion as $$swapVersion } from ${JSON.stringify(import.meta.url)};`,
	];
	return `${code.slice(0, start)}${ownFooter}\n${imports.join("\n")}`;
}

/** The component in a boundary that takes errors only while `swapVersion` starts it. */
export function guardStart(component: Start, svelte: SvelteClient): Start {
	const guarded: Start = (anchor, props) => {
		let exports: unknown;
		const fragment = svelte.comment();
		const boundary = {
			get onerror() {
				return startErrors.get(guarded);
			},
		};
		svelte.boundary(svelte.first_child(fragment), boundary, (inside) => {
			exports = component(inside, props);
		});
		svelte.append(anchor, fragment);
		return exports;
	};
	// Svelte writes the file's name on its components.
	return Object.assign(guarded, component);
}

/**
 * Shows the version `next` wherever the app has the component. When it throws while it starts, in its
 * effects too, the error is logged and the version before is shown again. Tells whether it started.
 */
export async function swapVersion(
	running: Component,
	next: Component,
	svelte: SvelteClient,
): Promise<boolean> {
	const { update, current } = running[svelte.HMR]!;
	const { fn } = next[svelte.HMR]!;
	const before = lastStarted.get(current) ?? running;
	let hasFailed = false;
	startErrors.set(fn, (error) => {
		if (hasFailed) return;
		hasFailed = true;
		console.error(error);
		lastStarted.set(current, before);
		update(before);
	});
	lastStarted.set(current, next);
	update(next);
	await svelte.tick();
	// Behind an `await` it still starts, which may take long: that is no reason to wait here.
	void svelte.settled().then(() => startErrors.delete(fn));
	return !hasFailed;
}
