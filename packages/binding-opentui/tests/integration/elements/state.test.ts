import { RGBA } from "@opentui/core";
import type { OptimizedBuffer, TabSelectRenderable } from "@opentui/core";
import { flushSync } from "svelte";
import { SvelteMap } from "svelte/reactivity";
import { describe, expect, it, vi } from "vitest";

import { elementOf } from "../../../src/index.ts";
import { start } from "../../helpers/app.ts";
import type { TestApp } from "../../helpers/app.ts";

/** Waits for a frame OpenTUI draws because something asked for it. */
async function drawn(app: TestApp, text: string): Promise<void> {
	flushSync();
	await vi.waitFor(() => expect(app.setup.captureCharFrame()).toContain(text));
}

describe("an option whose value is state", () => {
	it("follows an array that is changed in place", async () => {
		const List = svelte`
			<script>
				let options = $state([{ name: "one", description: "" }]);
				export const add = (name) => options.push({ name, description: "" });
				export const rename = (name) => (options[0].name = name);
			</script>
			<select {options} height={4} width={12} showDescription={false} />
		`;
		const app = await start(List);
		expect(await app.frame()).toContain("one");
		app.exports.add("two");
		await drawn(app, "two");
		app.exports.rename("first");
		await drawn(app, "first");
	});

	it("follows a cell of a table that is replaced", async () => {
		const Table = svelte`
			<script>
				const chunk = (text) => ({ __isChunk: true, text });
				let content = $state([[[chunk("a")], [chunk("b")]]]);
				export const change = (text) => (content[0][1] = [chunk(text)]);
			</script>
			<text-table {content} />
		`;
		const app = await start(Table);
		expect(await app.frame()).toContain("b");
		app.exports.change("changed");
		await drawn(app, "changed");
	});

	it("follows a SvelteMap", async () => {
		const signs = new SvelteMap([[0, { before: "!" }]]);
		const Lines = svelte`
			<script>let { signs } = $props();</script>
			<line-number lineSigns={signs}><code content={"a\nb"} /></line-number>
		`;
		const app = await start(Lines, { signs });
		expect(await app.frame()).toContain("!");
		signs.set(1, { before: "?" });
		await drawn(app, "?");
	});

	it("follows the options of a part, and those of the value that came last", async () => {
		const Scroll = svelte`
			<script>
				const first = $state({ paddingLeft: 1 });
				const second = $state({ paddingLeft: 2 });
				let isSecond = $state(false);
				export const swap = () => (isSecond = true);
				export const set = (a, b) => { first.paddingLeft = a; second.paddingLeft = b; };
			</script>
			<scrollbox height={3} contentOptions={isSecond ? second : first}><text>x</text></scrollbox>
		`;
		const app = await start(Scroll);
		app.exports.set(3, 4);
		expect(await app.frame()).toBe("   x");
		app.exports.swap();
		expect(await app.frame()).toBe("    x");
		app.exports.set(9, 5);
		expect(await app.frame()).toBe("     x");
	});

	it("goes back to its default when its key is deleted from the options of a part", async () => {
		const Scroll = svelte`
			<script>
				const contentOptions = $state({ gap: 1 });
				const bar = $state({ showArrows: true });
				export const drop = () => { delete contentOptions.gap; delete bar.showArrows; };
			</script>
			<scrollbox height={3} {contentOptions} verticalScrollbarOptions={bar}>
				<text>a</text><text>b</text><text>c</text><text>d</text>
			</scrollbox>
		`;
		const app = await start(Scroll);
		expect(await app.frame()).toMatch(/^a +▲\n/);
		app.exports.drop();
		expect(await app.frame()).toMatch(/^a +[^▲ ]?\nb/);
	});

	it("is followed on when its element left the screen and came back at once", async () => {
		const Moves = svelte`
			<script>
				import { Portal } from "@sohedra/svelte-opentui";
				let options = $state([{ name: "one", description: "" }]);
				let box;
				let target = $state.raw(null);
				export const show = (isShown) => (target = isShown ? box : null);
				export const add = (name) => options.push({ name, description: "" });
			</script>
			<box bind:this={box} />
			<Portal {target}><select {options} height={6} width={12} showDescription={false} /></Portal>
		`;
		const app = await start(Moves);
		app.exports.show(true);
		expect(await app.frame()).toContain("one");
		app.exports.show(false);
		flushSync();
		app.exports.add("two");
		flushSync();
		app.exports.show(true);
		expect(await app.frame()).toContain("two");
		app.exports.add("three");
		expect(await app.frame()).toContain("three");
	});

	it("that OpenTUI refuses after a change shows the boundary around the element", async () => {
		const Guarded = svelte`
			<script>
				let keyBindings = $state([]);
				let width = $state(5);
				export const widen = () => (width = 6);
				export const spoil = () => keyBindings.push(null);
			</script>
			<text>before</text>
			<svelte:boundary>
				<select {keyBindings} {width} height={1} />
				{#snippet failed(error)}<text>failed</text>{/snippet}
			</svelte:boundary>
		`;
		const app = await start(Guarded);
		app.exports.widen();
		await app.frame();
		app.exports.spoil();
		expect(await app.frame()).toBe("before\nfailed");
	});

	it("is read no more in the update that takes the element away", async () => {
		const Named = svelte`
			<script>
				let user = $state({ name: "ada" });
				const options = $state([{ get name() { return user.name; }, description: "" }]);
				export const leave = () => (user = null);
			</script>
			<text>before</text>
			{#if user}<select {options} height={1} showDescription={false} />{/if}
		`;
		const app = await start(Named);
		app.exports.leave();
		expect(await app.frame()).toBe("before");
	});

	it("can be in a layer that a cleanup mounts", async () => {
		const Late = svelte`<box border={["left"]}><text>late</text></box>`;
		const Leaves = svelte`
			<script>
				import { mount } from "../../../src/index.ts";
				let { Late, target } = $props();
				let isShown = $state(true);
				export const hide = () => (isShown = false);
				const cleanup = () => () => mount(Late, { target: target() });
			</script>
			{#if isShown}<box {@attach cleanup} />{/if}
		`;
		const app = await start(Leaves, { Late, target: () => elementOf(app.renderer.root) });
		app.exports.hide();
		expect(await app.frame()).toContain("late");
	});

	it("is not followed into the value of a choice, which is the app's own", async () => {
		const read = vi.fn(() => "mine");
		const Choices = svelte`
			<script>
				let { read } = $props();
				const options = $state([{ name: "one", description: "", value: { get own() { return read(); } } }]);
			</script>
			<select {options} height={2} />
		`;
		const app = await start(Choices, { read });
		await app.frame();
		expect(read).not.toHaveBeenCalled();
	});

	it("tells OpenTUI of a field that changed", async () => {
		const Composing = svelte`
			<script>
				const traits = $state({ status: "one" });
				export const change = () => (traits.status = "two");
			</script>
			<textarea {traits} />
		`;
		const app = await start(Composing);
		const changed = vi.fn();
		app.renderer.root.getChildren()[0]!.on("traits-changed", changed);
		app.exports.change();
		await app.frame();
		expect(changed).toHaveBeenCalledOnce();
	});

	it("is read no more once the element is gone", async () => {
		const read = vi.fn();
		const Gone = svelte`
			<script>
				let { read } = $props();
				let isShown = $state(true);
				let name = $state("one");
				const options = $state([{ get name() { read(); return name; }, description: "" }]);
				export const hide = () => (isShown = false);
				export const rename = () => (name = "two");
			</script>
			{#if isShown}<select {options} height={2} />{/if}
		`;
		const app = await start(Gone, { read });
		app.exports.hide();
		await app.frame();
		read.mockClear();
		app.exports.rename();
		await app.frame();
		expect(read).not.toHaveBeenCalled();
	});
});

describe("a paint hook", () => {
	const Painted = svelte`
		<script>
			let { paint } = $props();
			let count = $state(0);
			let isShown = $state(true);
			let other = $state(false);
			export const add = () => count++;
			export const hide = () => (isShown = false);
			export const swap = () => (other = true);
			const swapped = (buffer) => paint(buffer, "swapped");
		</script>
		{#if isShown}
			<box width={12} height={1} renderAfter={other ? swapped : (buffer) => paint(buffer, count)} />
		{/if}
	`;
	const paint = (buffer: OptimizedBuffer, text: unknown): void => {
		buffer.drawText(`n=${String(text)}`, 0, 0, RGBA.fromHex("#ffffff"));
	};

	it("draws again when state it read changes", async () => {
		const app = await start(Painted, { paint });
		expect(await app.frame()).toBe("n=0");
		app.exports.add();
		await drawn(app, "n=1");
		app.exports.add();
		await drawn(app, "n=2");
	});

	it("that throws draws again when the state it read changes", async () => {
		const app = await start(
			svelte`
			<script>
				let { paint } = $props();
				let user = $state(null);
				export const load = () => (user = "ada");
			</script>
			<box width={5} height={1} renderAfter={(buffer) => paint(buffer, user.length)} />
		`,
			{ paint },
		);
		app.renderer.on("render:error", () => {});
		await app.setup.renderOnce();
		const asked = vi.spyOn(app.renderer, "requestRender");
		app.exports.load();
		flushSync();
		expect(asked).toHaveBeenCalled();
		expect(await app.frame()).toBe("n=3");
	});

	it("draws when it is replaced", async () => {
		const app = await start(Painted, { paint });
		expect(await app.frame()).toBe("n=0");
		app.exports.swap();
		await drawn(app, "n=swapped");
	});

	it("hears no state once its element is gone", async () => {
		const seen = vi.fn();
		const app = await start(Painted, { paint: seen });
		await app.frame();
		app.exports.hide();
		await app.frame();
		seen.mockClear();
		app.exports.add();
		await app.frame();
		expect(seen).not.toHaveBeenCalled();
	});

	it("that throws tells OpenTUI, as without the binding", async () => {
		const error = new Error("paint");
		const Throws = svelte`
			<script>let { error } = $props();</script>
			<box width={2} height={1} renderAfter={() => { throw error; }} />
		`;
		const app = await start(Throws, { error });
		const heard = vi.fn();
		app.renderer.on("render:error", heard);
		await app.frame();
		expect(heard.mock.calls[0]?.[0]).toMatchObject({ error });
	});
});

describe.each(["select", "tab-select"])("selectedIndex of a <%s>", (tag) => {
	const Choices = svelte`
		<script>
			let { tag, onChange, names = ["a", "b"] } = $props();
			let options = $state(names.map((name) => ({ name, description: "" })));
			let selected = $state(0);
			export const add = (name) => options.push({ name, description: "" });
			export const select = (index) => (selected = index);
		</script>
		<svelte:element this={tag} focused selectedIndex={selected} {options} {onChange} width={60} height={9} />
	`;
	const selection = (app: TestApp): number =>
		(app.renderer.root.getChildren() as [TabSelectRenderable])[0].getSelectedIndex();

	it("waits for the option it is meant for", async () => {
		const onChange = vi.fn();
		const app = await start(Choices, { tag, onChange });
		app.exports.add("c");
		app.exports.select(2);
		await app.frame();
		expect(selection(app)).toBe(2);
		app.exports.select(4);
		await app.frame();
		expect(selection(app)).toBe(2);
		app.exports.add("d");
		app.exports.add("e");
		await app.frame();
		expect(selection(app)).toBe(4);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("leaves the user where they went meanwhile", async () => {
		const app = await start(Choices, { tag, names: ["a", "b", "c"] });
		app.exports.select(5);
		await app.frame();
		app.setup.mockInput.pressArrow(tag === "select" ? "up" : "left");
		app.exports.add("d");
		await app.frame();
		expect(selection(app)).toBe(1);
	});
});

describe("selectedIndex of a <tab-select>", () => {
	const Tabs = svelte`
		<script>
			let { index = 0, onChange } = $props();
			let selected = $state(index);
			const options = Array.from({ length: 9 }, (_, i) => ({ name: "tab" + i, description: "" }));
			export const select = (next) => (selected = next);
		</script>
		<tab-select {options} tabWidth={8} width={24} selectedIndex={selected} {onChange} />
	`;

	it("is there from the start and follows state, scrolled into view, without onChange", async () => {
		const onChange = vi.fn();
		const app = await start(Tabs, { index: 7, onChange });
		expect(await app.frame()).toContain("tab7");
		const [tabs] = app.renderer.root.getChildren() as [TabSelectRenderable];
		expect(tabs.getSelectedIndex()).toBe(7);
		app.exports.select(1);
		expect(await app.frame()).toContain("tab1");
		expect(tabs.getSelectedIndex()).toBe(1);
		app.exports.select(99);
		await app.frame();
		expect(tabs.getSelectedIndex()).toBe(8);
		expect(onChange).not.toHaveBeenCalled();
	});
});

it("traits of a <textarea> are there from the start", async () => {
	const app = await start(svelte`<textarea traits={{ status: "Composing" }} />`);
	expect(app.renderer.root.getChildren()[0]).toHaveProperty("traits", { status: "Composing" });
});
