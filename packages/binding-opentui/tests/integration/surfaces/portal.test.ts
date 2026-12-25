import { BoxRenderable } from "@opentui/core";
import type { Renderable } from "@opentui/core";
import { createTestRenderer } from "@opentui/core/testing";
import { flushSync } from "svelte";
import { describe, expect, it, onTestFinished } from "vitest";

import { mount, render } from "../../../src/index.ts";
import { frameOf, start, testRenderer } from "../../helpers/app.ts";

describe("<Portal>", () => {
	it("shows its content in the app's root, after the app", async () => {
		const app = await start(svelte`
			<script>import { Portal } from "@sohedra/svelte-opentui";</script>
			<box>
				<text>before</text>
				<Portal><text>one</text>{"two"}</Portal>
				<text>after</text>
				<Portal><text>three</text></Portal>
			</box>
		`);
		expect(await app.frame()).toBe("before\nafter\none\ntwo\nthree");
	});

	it("shows it in an element, a dialog of its own, and goes with its owner", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let target = $state();
				let shown = $state(true);
				export const box = () => target;
				export function hide() { shown = false; }
			</script>
			<box bind:this={target} />
			{#if shown}
				<Portal {target}><box border title="Portal"><text>content</text></box></Portal>
			{/if}
			<text>end</text>
		`);
		expect(await app.frame()).toMatch(/^┌─Portal─+┐\n│content +│\n└─+┘\nend$/);
		const target = app.exports.box().renderable;
		const [content] = target.getChildren();
		app.exports.hide();
		expect(await app.frame()).toBe("end");
		expect(target.getChildren()).toEqual([]);
		expect(content.isDestroyed).toBe(true);
	});

	it("moves to another target with its objects, its focus and what was typed", async () => {
		const app = await start(svelte`
			<script>
				import { elementOf, Portal, useRenderer } from "@sohedra/svelte-opentui";
				const root = elementOf(useRenderer().root);
				let left = $state();
				let isLeft = $state(false);
				let input = $state();
				let starts = 0;
				const started = () => void starts++;
				export const field = () => input;
				export const count = () => starts;
				export function move() { isLeft = !isLeft; }
			</script>
			<box bind:this={left}><text>left</text></box>
			<Portal target={isLeft ? left : root}>
				<input bind:this={input} focused {@attach started} />
			</Portal>
			<text>app</text>
		`);
		await app.setup.mockInput.typeText("hi");
		const object = app.exports.field().renderable;
		expect(await app.frame()).toBe("left\napp\nhi");
		for (const frame of ["left\nhi\napp", "left\napp\nhi"]) {
			app.exports.move();
			expect(await app.frame()).toBe(frame);
			expect(app.exports.field().renderable).toBe(object);
			expect(object.focused).toBe(true);
			expect(app.exports.count()).toBe(1);
		}
	});

	it("has the contexts of where it is written, and its errors reach the boundary there", async () => {
		const app = await start(svelte`
			<script>
				import { getContext, setContext } from "svelte";
				import { Portal } from "@sohedra/svelte-opentui";
				import Child from "./fixtures/reads-context.svelte";
				setContext("value", "inside");
				let step = $state(0);
				export function next() { step++; }
			</script>
			{#snippet block()}<box />{/snippet}
			<Portal><Child /></Portal>
			<svelte:boundary>
				<Portal>
					{#if step === 0}<text>fine</text>{:else}<text>{@render block()}</text>{/if}
				</Portal>
				{#snippet failed(error)}<text>{error.code}</text>{/snippet}
			</svelte:boundary>
		`);
		expect(await app.frame()).toBe("inside\nfine");
		app.exports.next();
		await expect.poll(app.frame).toBe("block_in_text\ninside");
	});

	it("shows a portal in a portal, and what is switched in it", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let isFirst = $state(true);
				export function toggle() { isFirst = !isFirst; }
			</script>
			<Portal>
				{#if isFirst}
					<text>first</text>
					<Portal><text>inner</text></Portal>
				{:else}
					<text>second</text>
				{/if}
			</Portal>
		`);
		expect(await app.frame()).toBe("first\ninner");
		app.exports.toggle();
		expect(await app.frame()).toBe("second");
		app.exports.toggle();
		expect(await app.frame()).toBe("first\ninner");
	});

	it("keeps its place when its target is named another way", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
				let target = $state.raw(elementOf(useRenderer().root));
				export function rename(root) { target = root; }
			</script>
			<Portal {target}><text>first</text></Portal>
			<Portal><text>second</text></Portal>
		`);
		app.exports.rename(app.renderer.root);
		expect(await app.frame()).toBe("first\nsecond");
	});

	it("goes with the row of a list that holds it, also when rows move", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let rows = $state(["a", "b", "c"]);
				export function set(next) { rows = next; }
			</script>
			{#each rows as row (row)}<Portal><text>{row}</text></Portal>{/each}
		`);
		expect(await app.frame()).toBe("a\nb\nc");
		app.exports.set(["c", "a"]);
		expect(await app.frame()).toBe("a\nc");
		app.exports.set([]);
		expect(await app.frame()).toBe("");
		expect(app.renderer.root.getChildren()).toEqual([]);
	});

	it("keeps its content when a list in the target becomes empty", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let target = $state();
				let rows = $state(["row"]);
				export function set(next) { rows = next; }
			</script>
			<box bind:this={target}>{#each rows as row (row)}<text>{row}</text>{/each}</box>
			<Portal {target}><text>portal{rows.length}</text></Portal>
		`);
		expect(await app.frame()).toBe("row\nportal1");
		app.exports.set([]);
		expect(await app.frame()).toBe("portal0");
		app.exports.set(["again"]);
		expect(await app.frame()).toBe("portal1\nagain");
	});

	it("takes a renderable no app made, and survives its end", async () => {
		const setup = await testRenderer();
		const target = new BoxRenderable(setup.renderer, {});
		setup.renderer.root.add(target);
		const app = await render(
			svelte`
				<script>
					import { Portal } from "@sohedra/svelte-opentui";
					let { target } = $props();
					let width = $state(1);
					export function widen() { width++; }
				</script>
				<Portal {target}><box {width}>x</box></Portal>
			`,
			{ renderer: setup.renderer, props: { target } },
		);
		expect(await frameOf(setup)).toBe("x");
		target.destroyRecursively();
		app.exports["widen"]();
		flushSync();
		await app.unmount();
		expect(await frameOf(setup)).toBe("");
	});

	it("waits off the screen while its element is not there, and never starts in the root", async () => {
		const parents: unknown[] = [];
		const app = await start(
			svelte`
				<script>
					import { Portal } from "@sohedra/svelte-opentui";
					let { parents } = $props();
					let box = $state();
					let input = $state();
					let isShown = $state(true);
					export function show(next) { isShown = next; }
					export const field = () => input;
					const placed = (element) => parents.push(element.renderable?.parent?.id);
				</script>
				{#if isShown}<box id="box" bind:this={box}><text>box</text></box>{/if}
				<text>app</text>
				<Portal target={box}><input bind:this={input} focused {@attach placed} /></Portal>
			`,
			{ parents },
		);
		expect(parents).toEqual([undefined]);
		await app.setup.mockInput.typeText("abc");
		expect(await app.frame()).toBe("box\nabc\napp");
		app.exports.show(false);
		expect(await app.frame()).toBe("app");
		expect(app.renderer.currentFocusedRenderable).toBeNull();
		app.exports.show(true);
		await app.frame();
		await app.setup.mockInput.typeText("again");
		expect(await app.frame()).toBe("box\nagain\napp");
	});

	it("leaves a target that is still there when it is given none, and keeps its state", async () => {
		const app = await start(svelte`
			<script>
				import { elementOf, Portal, useRenderer } from "@sohedra/svelte-opentui";
				const root = elementOf(useRenderer().root);
				let target = $state.raw(root);
				let count = $state(0);
				export function show(isShown) { target = isShown ? root : null; }
				export function add() { count++; }
			</script>
			<Portal {target}><text>content {count}</text></Portal>
		`);
		app.exports.show(false);
		expect(await app.frame()).toBe("");
		app.exports.add();
		app.exports.show(true);
		expect(await app.frame()).toBe("content 1");
	});

	it("keeps what was typed when another element takes the target's place at once", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let box = $state();
				let version = $state(1);
				export function next() { version++; }
			</script>
			{#key version}<box bind:this={box}><text>box {version}</text></box>{/key}
			<Portal target={box}><input focused /></Portal>
		`);
		await app.setup.mockInput.typeText("abc");
		app.exports.next();
		expect(await app.frame()).toBe("box 2\nabc");
	});

	it("tells a missing target prop from one that is undefined, also in a spread", async () => {
		const app = await start(svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				const given = { target: undefined };
				const none = {};
			</script>
			<Portal {...given}><text>given</text></Portal>
			<Portal {...none}><text>none</text></Portal>
		`);
		expect(await app.frame()).toBe("none");
	});

	it("refuses a target that is no element", async () => {
		const app = start(svelte`
			<script>import { Portal } from "@sohedra/svelte-opentui";</script>
			<Portal target={{}}>x</Portal>
		`);
		await expect(app).rejects.toMatchObject({ code: "portal_target" });
	});
});

describe("<Portal> and scrollback surfaces", () => {
	const Host = svelte`
		<script>
			import { untrack } from "svelte";
			import { Portal } from "@sohedra/svelte-opentui";
			let { first } = $props();
			let target = $state.raw(untrack(() => first));
			let label = $state(0);
			let text = $state();
			export const object = () => text.renderable;
			export function move(next) { target = next; label++; }
		</script>
		<text>footer</text>
		<Portal {target}><text bind:this={text}>portal{label}</text>loose{label}</Portal>
	`;

	async function splitFooter() {
		const setup = await createTestRenderer({
			width: 16,
			height: 8,
			footerHeight: 4,
			screenMode: "split-footer",
			externalOutputMode: "capture-stdout",
		});
		onTestFinished(() => setup.dispose());
		return setup;
	}

	it("shows its content in one, and makes it again in another scene", async () => {
		const setup = await splitFooter();
		const left = setup.renderer.createScrollbackSurface();
		const right = setup.renderer.createScrollbackSurface();
		const app = await render(Host, {
			renderer: setup.renderer,
			props: { first: left.root as Renderable | null },
		});
		const { move, object } = app.exports as {
			move(next: Renderable | null): void;
			object(): Renderable;
		};
		const inLeft = object();
		expect(inLeft.ctx.nativeScene).toBe(left.renderContext.nativeScene);
		expect(await frameOf(setup)).toBe("footer");

		move(right.root);
		flushSync();
		expect(inLeft.isDestroyed).toBe(true);
		expect(left.root.getChildren()).toEqual([]);
		expect(object().ctx.nativeScene).toBe(right.renderContext.nativeScene);
		right.render();
		right.commitRows(0, right.height);
		expect(setup.externalOutput.takeText()).toContain("portal1\nloose1");

		move(setup.renderer.root);
		expect(await frameOf(setup)).toBe("footer\nportal2\nloose2");
		expect(right.root.getChildren()).toEqual([]);
	});
});

it("keeps its loose text apart from the text beside it, and so does a layer", async () => {
	const Toasts = svelte`
		<script>
			import { Portal } from "@sohedra/svelte-opentui";
			let shown = $state(["Saved", "Sent"]);
			let status = $state("Ready");
			export const change = () => { shown = ["Sent"]; status = "Done"; };
		</script>
		{status}
		<box height={1}>box</box>
		{#each shown as toast (toast)}<Portal>{toast}</Portal>{/each}
	`;
	const app = await start(Toasts);
	mount(svelte`Layer`, { target: app.renderer.root });
	expect(await app.frame()).toBe("Ready\nbox\nSaved\nSent\nLayer");
	app.exports.change();
	expect(await app.frame()).toBe("Done\nbox\nSent\nLayer");
	expect(app.renderer.root.getChildren()).toHaveLength(4);
});

it("a block that comes into the target later is placed before the content's loose text", async () => {
	const app = await start(svelte`
		<script>
			import { Portal } from "@sohedra/svelte-opentui";
			let isShown = $state(false);
			export const show = () => (isShown = true);
		</script>
		<text>first</text>
		{#if isShown}<text>second</text>{/if}
		<Portal>portal</Portal>
	`);
	expect(await app.frame()).toBe("first\nportal");
	app.exports.show();
	expect(await app.frame()).toBe("first\nsecond\nportal");
});

it("keeps its loose text apart from that of the element it moves into", async () => {
	const app = await start(svelte`
		<script>
			import { Portal } from "@sohedra/svelte-opentui";
			let box = $state();
		</script>
		<box bind:this={box}>Status</box>
		<Portal target={box}>Saved</Portal>
	`);
	expect(await app.frame()).toBe("Status\nSaved");
});
