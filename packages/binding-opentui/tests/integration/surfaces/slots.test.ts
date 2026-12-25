import { createSlotRegistry } from "@opentui/core";
import type { PluginErrorEvent, SlotRegistry } from "@opentui/core";
import type { Snippet } from "svelte";
import { expect, it, vi } from "vitest";

import { createSlot, createSvelteSlotRegistry, render } from "../../../src/index.ts";
import type { SlotContent, SveltePlugin } from "../../../src/index.ts";
import { frameOf, testRenderer } from "../../helpers/app.ts";
import * as snippets from "./fixtures/snippets.svelte";

// Boundary: TypeScript knows only the default export of a .svelte file.
const { blockInText, failed, failingPlaceholder, greeting } = snippets as unknown as {
	blockInText: Snippet;
	failed: Snippet<[PluginErrorEvent]>;
	failingPlaceholder: Snippet;
	greeting: Snippet<[HostContext, { user: string }]>;
};

interface HostContext {
	appName: string;
	log: string[];
}
type Slots = { statusbar: { user: string }; sidebar: { items: string[] } };
type Registry = SlotRegistry<SlotContent, Slots, HostContext>;

const Probe = svelte`
	<script>
		let { context, user = "", label = "probe" } = $props();
		$effect(() => {
			context.log.push("+" + label);
			return () => context.log.push("-" + label);
		});
	</script>
	<text>{label}:{user}</text>
`;
const Alpha = svelte`
	<script>
		let { context } = $props();
		$effect(() => { context.log.push("+alpha"); return () => context.log.push("-alpha"); });
	</script>
	<text>alpha</text>
`;
const Beta = svelte`
	<script>
		let { context } = $props();
		$effect(() => { context.log.push("+beta"); return () => context.log.push("-beta"); });
	</script>
	<text>beta</text>
`;
const Fails = svelte`
	<script>const fail = () => { throw new Error("subtree failed"); };</script>
	<box><text>half</text><text>{fail()}</text></box>
`;
const FailsLater = svelte`
	<script>$effect(() => { throw new Error("effect failed"); });</script>
	<text>half</text>
`;

const Host = svelte`
	<script>
		import { createSlot } from "@sohedra/svelte-opentui";
		import Fallback from "./fixtures/logs-mount.svelte";
		let { registry, mode, placeholder } = $props();
		const Slot = createSlot(registry, { pluginFailurePlaceholder: placeholder });
		let user = $state("ava");
		export function setUser(next) { user = next; }
	</script>
	<Slot {mode} name="statusbar" {user}>
		<Fallback log={registry.context.log} />
	</Slot>
`;

async function startSlots(
	plugins: SveltePlugin<Slots, HostContext>[] = [],
	{ props = {}, host = Host }: { props?: Record<string, unknown>; host?: typeof Host } = {},
) {
	const setup = await testRenderer(60, 10);
	const context: HostContext = { appName: "host", log: [] };
	const registry: Registry = createSvelteSlotRegistry(setup.renderer, context);
	const errors: string[] = [];
	registry.onPluginError(({ pluginId, slot, phase, source, error }) => {
		errors.push([pluginId, slot, phase, source, error.message].join(":"));
	});
	for (const plugin of plugins) {
		registry.register(plugin);
	}
	const app = await render(host, { renderer: setup.renderer, props: { registry, ...props } });
	return { ...app, registry, errors, log: context.log, frame: () => frameOf(setup) };
}

function plugin(
	id: string,
	content: () => SlotContent,
	order = 0,
): SveltePlugin<Slots, HostContext> {
	return { id, order, slots: { statusbar: content } };
}

it("has one registry for each renderer, and refuses another context", async () => {
	const { renderer } = await testRenderer();
	const context = { appName: "one" };
	const registry = createSvelteSlotRegistry<Slots, typeof context>(renderer, context);
	expect(createSvelteSlotRegistry<Slots, typeof context>(renderer, context)).toBe(registry);
	expect(() => createSvelteSlotRegistry(renderer, { appName: "one" })).toThrow("different context");
});

it("shows the children alone while no plugin has the slot", async () => {
	const app = await startSlots([{ id: "other", slots: { sidebar: () => Alpha } }]);
	expect(await app.frame()).toBe("fallback");
});

it("shows a component and a snippet after the children, with the slot's current props", async () => {
	const app = await startSlots([
		plugin("component", () => Probe),
		plugin("snippet", () => greeting),
		{ id: "chosen", slots: { statusbar: (_context, { user }) => (user === "kai" ? Alpha : null) } },
	]);
	expect(await app.frame()).toBe("fallback\nprobe:ava\nhost greets ava");
	app.exports["setUser"]("kai");
	expect(await app.frame()).toBe("fallback\nprobe:kai\nhost greets kai\nalpha");
	expect(app.log).toEqual(["+probe", "+fallback", "+alpha"]);
});

it("replaces the children with every plugin, in order, and never starts them", async () => {
	const app = await startSlots([plugin("late", () => Beta, 10), plugin("early", () => Alpha)], {
		props: { mode: "replace" },
	});
	expect(await app.frame()).toBe("alpha\nbeta");
	expect(app.log).toEqual(["+alpha", "+beta"]);
});

it("shows the first plugin only with single_winner, and the children when that one fails", async () => {
	const app = await startSlots([plugin("late", () => Beta, 10), plugin("early", () => Alpha)], {
		props: { mode: "single_winner" },
	});
	expect(await app.frame()).toBe("alpha");
	app.registry.register(plugin("broken", () => Fails, -1));
	await expect.poll(app.frame).toBe("fallback");
	expect(app.log).toEqual(["+alpha", "-alpha", "+fallback"]);
});

it("follows plugins that come and go", async () => {
	const app = await startSlots([], { props: { mode: "replace" } });
	expect(await app.frame()).toBe("fallback");
	const unregister = app.registry.register(plugin("one", () => Alpha));
	expect(await app.frame()).toBe("alpha");
	unregister();
	expect(await app.frame()).toBe("fallback");
	expect(app.log.filter((entry) => entry.endsWith("alpha"))).toEqual(["+alpha", "-alpha"]);
});

it("keeps the children while plugins of other slots change", async () => {
	const app = await startSlots(
		[plugin("owner", () => Alpha), { id: "side", slots: { sidebar: () => Beta } }],
		{ props: { mode: "replace" } },
	);
	app.registry.unregister("owner");
	expect(await app.frame()).toBe("fallback");
	for (const order of [1, 2, 3]) {
		app.registry.updateOrder("side", order);
		await app.frame();
	}
	app.registry.unregister("side");
	expect(await app.frame()).toBe("fallback");
	expect(app.log.filter((entry) => entry.endsWith("fallback"))).toEqual(["+fallback"]);
});

it("moves a plugin when the order changes, without starting it again", async () => {
	const app = await startSlots([plugin("alpha", () => Alpha), plugin("beta", () => Beta, 10)]);
	app.registry.updateOrder("beta", -1);
	expect(await app.frame()).toBe("fallback\nbeta\nalpha");
	expect(app.log).toEqual(["+alpha", "+beta", "+fallback"]);
});

it("shows another slot when its name changes", async () => {
	const app = await startSlots(
		[plugin("status", () => Alpha), { id: "side", slots: { sidebar: () => Beta } }],
		{
			host: svelte`
				<script>
					import { createSlot } from "@sohedra/svelte-opentui";
					let { registry } = $props();
					const Slot = createSlot(registry);
					let name = $state("statusbar");
					export function next() { name = "sidebar"; }
				</script>
				<Slot {name} mode="replace"><text>fallback</text></Slot>
			`,
		},
	);
	expect(await app.frame()).toBe("alpha");
	app.exports["next"]();
	expect(await app.frame()).toBe("beta");
});

it("gives a plugin's component the contexts around the slot", async () => {
	const ReadsContext = svelte`
		<script>import { getContext } from "svelte";</script>
		<text>{getContext("value")}</text>
	`;
	const app = await startSlots([plugin("reader", () => ReadsContext)], {
		host: svelte`
			<script>
				import { setContext } from "svelte";
				import { createSlot } from "@sohedra/svelte-opentui";
				let { registry } = $props();
				const Slot = createSlot(registry);
				setContext("value", "inside");
			</script>
			<Slot name="statusbar" />
		`,
	});
	expect(await app.frame()).toBe("inside");
});

const throws = (): never => {
	throw new Error("call failed");
};

it.each([
	{ what: "function", content: throws, message: "call failed" },
	{ what: "component", content: () => Fails, message: "subtree failed" },
	{ what: "effect", content: () => FailsLater, message: "effect failed" },
	{ what: "block in text", content: () => blockInText, message: "<box> is inside <text>" },
])("reports an error in a plugin's $what once, and leaves the others", async (broken) => {
	const { content, message } = broken;
	const plugins = [plugin("broken", content), plugin("healthy", () => Alpha, 1)];
	const app = await startSlots(plugins, { props: { mode: "replace" } });
	await expect.poll(app.frame).toBe("alpha");
	expect(app.errors).toEqual([
		expect.stringContaining("broken:statusbar:render:svelte:" + message),
	]);
	expect(app.log).toEqual(["+alpha"]);
});

it.each([
	{ what: "function", content: throws },
	{ what: "component", content: () => Fails },
	{ what: "effect", content: () => FailsLater },
	{ what: "empty", content: () => null },
	{ what: "blank", content: () => svelte`{#if false}<text>never</text>{/if}` },
])("shows the children when the only plugin's $what shows nothing", async ({ content }) => {
	const app = await startSlots([plugin("only", content)], { props: { mode: "replace" } });
	await expect.poll(app.frame).toBe("fallback");
});

it("shows the children while a plugin's content is switched off", async () => {
	const Switches = svelte`
		<script>let { user } = $props();</script>
		{#if user !== "nobody"}<text>{user}</text>{/if}
	`;
	const app = await startSlots([plugin("switches", () => Switches)], {
		props: { mode: "replace" },
	});
	expect(await app.frame()).toBe("ava");
	app.exports["setUser"]("nobody");
	await expect.poll(app.frame).toBe("fallback");
	app.exports["setUser"]("kai");
	await expect.poll(app.frame).toBe("kai");
});

it.each(["append", "replace"])("shows the placeholder of a failed plugin (%s)", async (mode) => {
	const plugins = [plugin("one", throws), plugin("two", () => Fails)];
	const app = await startSlots(plugins, { props: { mode, placeholder: failed } });
	const placeholders = "one failed\ntwo failed";
	await expect.poll(app.frame).toBe(mode === "append" ? "fallback\n" + placeholders : placeholders);
	expect(app.log).toEqual(mode === "append" ? ["+fallback"] : []);
});

it("reports a placeholder that fails too, and keeps the children", async () => {
	const app = await startSlots([plugin("broken", () => Fails)], {
		props: { mode: "replace", placeholder: failingPlaceholder },
	});
	await expect.poll(app.frame).toBe("fallback");
	expect(app.errors).toEqual([
		"broken:statusbar:render:svelte:subtree failed",
		"broken:statusbar:error_placeholder:svelte:placeholder failed",
	]);
});

it("follows the placeholder it is given for a plugin that has failed", async () => {
	const Switched = svelte`
		<script>
			import { createSlot } from "@sohedra/svelte-opentui";
			let { registry, placeholder } = $props();
			let isOn = $state(false);
			export const toggle = () => (isOn = !isOn);
			const Slot = createSlot(registry, {
				get pluginFailurePlaceholder() { return isOn ? placeholder : undefined; },
			});
		</script>
		<Slot name="statusbar" user="ava">
			<text>children</text>
		</Slot>
	`;
	const plugins = [plugin("one", () => Fails)];
	const app = await startSlots(plugins, { host: Switched, props: { placeholder: failed } });
	const without = await app.frame();
	app.exports.toggle();
	expect(await app.frame()).toContain("one failed");
	app.exports.toggle();
	expect(await app.frame()).toBe(without);
});

it("shows a failed plugin again once it is registered with another function", async () => {
	const app = await startSlots([plugin("one", throws)], { props: { mode: "replace" } });
	expect(await app.frame()).toBe("fallback");
	app.registry.batch(() => {
		app.registry.unregister("one");
		app.registry.register(plugin("one", () => Alpha));
	});
	expect(await app.frame()).toBe("alpha");
	expect(app.errors).toHaveLength(1);
});

it("asks a plugin again that failed for a prop, once that changes", async () => {
	const choosy: SveltePlugin<Slots, HostContext> = {
		id: "choosy",
		slots: { statusbar: (_context, { user }) => (user === "ava" ? throws() : Probe) },
	};
	const app = await startSlots([choosy], { props: { mode: "replace" } });
	await expect.poll(app.frame).toBe("fallback");
	app.exports["setUser"]("kai");
	await expect.poll(app.frame).toBe("probe:kai");
	app.exports["setUser"]("ava");
	await expect.poll(app.frame).toBe("fallback");
	expect(app.errors).toHaveLength(2);
});

it("shows a plugin that another plugin's component registers", async () => {
	const Registers = svelte`
		<script>
			import { untrack } from "svelte";
			let { context } = $props();
			untrack(() => context.registerMore());
		</script>
		<text>first</text>
	`;
	const app = await startSlots();
	Object.assign(app.registry.context, {
		registerMore: () => app.registry.register(plugin("second", () => Alpha, 1)),
	});
	app.registry.register(plugin("first", () => Registers));
	await expect.poll(app.frame).toBe("fallback\nfirst\nalpha");
});

it("takes its plugins down with the renderer, without a warning", async () => {
	const warn = vi.spyOn(console, "warn");
	const app = await startSlots([plugin("one", () => Alpha)]);
	app.renderer.destroy();
	await app.unmount();
	expect(app.log.slice(-2).toSorted()).toEqual(["-alpha", "-fallback"]);
	expect(warn).not.toHaveBeenCalled();
	warn.mockRestore();
});

it("tells what a plugin's function may return", async () => {
	const app = await startSlots([plugin("text", () => "status" as unknown as SlotContent)]);
	expect(app.errors[0]).toContain("returned a value of type string");
});

it("is typed by its registry with createSlot", async () => {
	const { renderer } = await testRenderer();
	const context: HostContext = { appName: "host", log: [] };
	const registry: Registry = createSvelteSlotRegistry(renderer, context);
	registry.register(plugin("snippet", () => greeting));
	const StatusSlot = createSlot(registry, { pluginFailurePlaceholder: failed });
	const types: Parameters<typeof StatusSlot>[1][] = [
		{ name: "statusbar", user: "ava" },
		{ name: "sidebar", items: [], mode: "replace" },
		// @ts-expect-error -- the slot's own props are required
		{ name: "statusbar" },
		// @ts-expect-error -- no such slot
		{ name: "footer" },
	];
	expect(types).toHaveLength(4);
	const wrong: SveltePlugin<Slots> = {
		id: "wrong",
		// @ts-expect-error -- a component is what the function returns, not the function
		slots: { statusbar: Alpha },
	};
	expect(wrong.id).toBe("wrong");

	const app = await render(
		svelte`
			<script>let { StatusSlot } = $props();</script>
			<text><StatusSlot name="statusbar" user="ava">base </StatusSlot></text>
		`,
		{ renderer, props: { StatusSlot } },
	);
	expect(app.renderer.root.getChildren()).toHaveLength(1);
});

it("works over a registry with a key of its own", async () => {
	const setup = await testRenderer();
	const registry = createSlotRegistry<SlotContent, Slots, HostContext>(setup.renderer, "mine", {
		appName: "mine",
		log: [],
	});
	registry.register(plugin("one", () => greeting));
	await render(Host, { renderer: setup.renderer, props: { registry } });
	expect(await frameOf(setup)).toBe("fallback\nmine greets ava");
});
