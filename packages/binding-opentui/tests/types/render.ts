import type { CliRenderer } from "@opentui/core";
import {
	createSlot,
	createSvelteSlotRegistry,
	mount,
	render,
	writeToScrollback,
} from "@sohedra/opentui";
import type {
	BoundSlotProps,
	MountOptions,
	RenderOptions,
	ScrollbackOptions,
} from "@sohedra/opentui";
import type { OpenTUIElement } from "@sohedra/opentui/elements";
import { testRender } from "@sohedra/opentui/testing";
import type { TestRenderOptions } from "@sohedra/opentui/testing";
import type { Component } from "svelte";

declare const NeedsProps: Component<{ log: string[] }>;
declare const TakesProps: Component<{ label?: string }>;

void render(TakesProps);
void render(TakesProps, { renderer: { exitOnCtrlC: false } });
void render(NeedsProps, { props: { log: [] } });
// @ts-expect-error: the component needs `log`.
void render(NeedsProps);
// @ts-expect-error: the component needs `log`.
void render(NeedsProps, { props: {} });
// @ts-expect-error: `log` is a list of strings.
void render(NeedsProps, { props: { log: [1] } });

// An `interface` has no index signature, and is the usual way to type `$props()`.
interface Needed {
	name: string;
}
interface Optional {
	name?: string;
}
declare const NeedsName: Component<Needed, { add(): void }>;
declare const TakesName: Component<Optional>;
declare const Any: Component;
declare const target: OpenTUIElement;
declare const renderer: CliRenderer;

export async function eachTakesAnInterface(): Promise<void> {
	const props: Needed = { name: "a" };
	const app = await render(NeedsName, { props });
	app.exports.add();
	mount(NeedsName, { target, props }).add();
	writeToScrollback(renderer, NeedsName, { props, width: 10 });
	(await testRender(NeedsName, { props, renderer: { width: 10 } })).exports.add();
}

export function eachTakesNoProps(): void {
	void render(TakesName);
	void render(Any);
	mount(TakesName, { target });
	writeToScrollback(renderer, TakesName);
	void testRender(TakesName, {});
}

export function eachNeedsTheProps(): void {
	// @ts-expect-error: the component needs `name`.
	void render(NeedsName);
	// @ts-expect-error: the component needs `name`.
	void render(NeedsName, { renderer });
	// @ts-expect-error: the component needs `name`.
	mount(NeedsName, { target });
	// @ts-expect-error: a layer needs a target.
	mount(TakesName);
	// @ts-expect-error: the component needs `name`.
	writeToScrollback(renderer, NeedsName);
	// @ts-expect-error: the component needs `name`.
	void testRender(NeedsName, { renderer: { width: 10 } });
}

export function eachChecksTheProps(): void {
	// @ts-expect-error: `name` is a string.
	void render(TakesName, { props: { name: 5 } });
	// @ts-expect-error: there is no `wrong`.
	void render(TakesName, { props: { wrong: true } });
	// @ts-expect-error: `name` is a string.
	mount(TakesName, { target, props: { name: 5 } });
	// @ts-expect-error: `name` is a string.
	writeToScrollback(renderer, TakesName, { props: { name: 5 } });
	// @ts-expect-error: `name` is a string.
	void testRender(TakesName, { props: { name: 5 } });
}

export function optionsCanBeMadeBefore(): void {
	const given: RenderOptions<Needed> = { props: { name: "a" }, renderer };
	void render(NeedsName, given);
	const layer: MountOptions<Needed> = { props: { name: "a" }, target: renderer.root };
	mount(NeedsName, layer);
	const none: RenderOptions = {};
	void render(Any, none);
	// @ts-expect-error: the component needs `name`.
	({}) satisfies RenderOptions<Needed>;
	// @ts-expect-error: the component needs `name`.
	({ target }) satisfies MountOptions<Needed>;
	// @ts-expect-error: the component needs `name`.
	({ width: 10 }) satisfies ScrollbackOptions<Needed>;
	// @ts-expect-error: the component needs `name`.
	({ renderer: { width: 10 } }) satisfies TestRenderOptions<Needed>;
}

interface Slots {
	statusbar: { user: string };
}
const registry = createSvelteSlotRegistry<Slots>(renderer, {});
createSlot(registry) satisfies Component<BoundSlotProps<Slots>>;
// @ts-expect-error: the props of a slot are an object.
createSvelteSlotRegistry<{ statusbar: string }>(renderer, {});
