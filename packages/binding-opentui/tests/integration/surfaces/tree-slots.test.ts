import { SlotTree } from "@opentui/core";
import type { SlotClaim } from "@opentui/core";
import type { Snippet } from "svelte";
import { expect, it, vi } from "vitest";

import { createTreeSlot, render } from "../../../src/index.ts";
import type { SlotContent } from "../../../src/index.ts";
import { frameOf, start, testRenderer } from "../../helpers/app.ts";
import * as snippets from "./fixtures/tree-snippets.svelte";

interface Input {
	user: string;
	log: string[];
}
type Slots = { footer: Input; "footer.status": Input; other: {} };

// Boundary: TypeScript knows only the default export of a .svelte file.
const { claimFailed, user } = snippets as unknown as {
	claimFailed: Snippet<[{ owner: string; claim: SlotClaim<SlotContent, Slots> }]>;
	user: Snippet<[Input]>;
};

const Before = svelte`
	<script>
		import { onMount } from "svelte";
		let { log } = $props();
		onMount(() => { log.push("+before"); return () => log.push("-before"); });
	</script>
	<text>[before]</text>
`;
const After = svelte`
	<script>
		import { onMount } from "svelte";
		let { log } = $props();
		onMount(() => { log.push("+after"); return () => log.push("-after"); });
	</script>
	<text>[after]</text>
`;
const Mine = svelte`<text>(mine)</text>`;
const Fails = svelte`
	<script>const fail = () => { throw new Error("claim failed"); };</script>
	<text>{fail()}</text>
`;

/** Claims that show a slot of their own, with the component that Footer puts in a context. */
const HostsStatus = svelte`
	<script>
		import { getContext } from "svelte";
		let input = $props();
		const TreeSlot = getContext("TreeSlot");
	</script>
	<TreeSlot path="footer.status" {input} />
`;
const HostsOther = svelte`
	<script>
		import { getContext } from "svelte";
		const TreeSlot = getContext("TreeSlot");
	</script>
	<TreeSlot path="other"><text>escaped</text></TreeSlot>
`;

/** A slot "footer", around a slot "footer.status" when it has `status`. */
const Footer = svelte`
	<script>
		import { setContext, untrack } from "svelte";
		let { TreeSlot, log = [], status = false } = $props();
		setContext("TreeSlot", untrack(() => TreeSlot));
		let user = $state("ava");
		let shown = $state(true);
		export function setUser(next) { user = next; }
		export function hide() { shown = false; }
	</script>
	<box flexDirection="row">
		{#if shown}
			<TreeSlot path="footer" input={{ user, log }}>
				{#if status}
					<TreeSlot path="footer.status" input={{ user, log }}><text>status</text></TreeSlot>
				{/if}
			</TreeSlot>
		{/if}
	</box>
`;

function treeWithErrors(): { tree: SlotTree<SlotContent, Slots>; errors: string[] } {
	const errors: string[] = [];
	const tree = new SlotTree<SlotContent, Slots>({
		onError: ({ owner, path, phase, error }) => {
			errors.push([owner, path, phase, error.message].join(":"));
		},
	});
	return { tree, errors };
}

it("places claims around the children, and starts each once", async () => {
	const { tree, errors } = treeWithErrors();
	const log: string[] = [];
	const a = tree.owner("a");
	a.claim({ after: "footer.status", render: () => After });
	a.claim({ append: "footer", render: () => user });
	const b = tree.owner("b");
	b.claim({ before: "footer.status", render: () => Before });
	const app = await start(Footer, { TreeSlot: createTreeSlot(tree), log, status: true });
	expect(await app.frame()).toBe("[before]status[after][ava]");

	app.exports.setUser("kai");
	b.reset();
	b.claim({ replace: "footer.status", render: () => Mine });
	expect(await app.frame()).toBe("(mine)[after][kai]");
	expect(log).toEqual(["+before", "+after", "-before"]);
	b.reset();
	expect(await app.frame()).toBe("status[after][kai]");
	expect(errors).toEqual([]);
});

it("refuses a slot whose path does not extend the one around it", async () => {
	const { tree } = treeWithErrors();
	const Wrong = svelte`
		<script>let { TreeSlot } = $props();</script>
		<TreeSlot path="footer" input={{ user: "ava", log: [] }}><TreeSlot path="other" /></TreeSlot>
	`;
	await expect(start(Wrong, { TreeSlot: createTreeSlot(tree) })).rejects.toThrow(
		'Slot "other" is mounted inside "footer"',
	);
});

it("shows a claim once when another claim shows its slot, and releases both", async () => {
	const { tree, errors } = treeWithErrors();
	const log: string[] = [];
	const TreeSlot = createTreeSlot(tree);
	tree.owner("host").claim({ append: "footer", render: () => HostsStatus });
	tree.owner("extension").claim({ append: "footer.status", render: () => After });
	const app = await start(Footer, { TreeSlot, log });
	expect(await app.frame()).toBe("[after]");
	expect(log).toEqual(["+after"]);
	app.exports.hide();
	expect(await app.frame()).toBe("");
	expect(log).toEqual(["+after", "-after"]);
	expect(tree.resolution().placed.size).toBe(0);
	expect(errors).toEqual([]);
});

it("checks a slot in a claim that replaces another against the replaced one", async () => {
	const { tree, errors } = treeWithErrors();
	const TreeSlot = createTreeSlot(tree);
	tree.owner("x").claim({ replace: "footer", render: () => HostsOther });
	const app = await start(Footer, { TreeSlot });
	expect(await app.frame()).toBe("");
	expect(errors).toEqual([
		expect.stringContaining(
			'Slot "other" is mounted inside "footer" but its path does not extend it',
		),
	]);
});

it("reports a claim that fails once, shows its placeholder, and leaves the others", async () => {
	const { tree, errors } = treeWithErrors();
	const TreeSlot = createTreeSlot(tree, { placeholder: claimFailed });
	tree.owner("component").claim({ append: "footer", render: () => Fails });
	tree.owner("function").claim({
		append: "footer",
		render: () => {
			throw new Error("render failed");
		},
	});
	tree.owner("healthy").claim({ append: "footer", render: () => user });
	const app = await start(Footer, { TreeSlot });
	await expect.poll(app.frame).toBe("(component)(function)[ava]");
	app.exports.setUser("kai");
	expect(await app.frame()).toBe("(component)(function)[kai]");
	expect(errors).toEqual([
		expect.stringContaining("component:footer:render:claim failed"),
		"function:footer:render:render failed",
	]);
});

it("moves to another slot when its path changes", async () => {
	const { tree } = treeWithErrors();
	tree.owner("a").claim({ replace: "other", render: () => Mine });
	const Moves = svelte`
		<script>
			let { TreeSlot } = $props();
			let path = $state("footer");
			export function next() { path = "other"; }
		</script>
		<TreeSlot {path}><text>{path}</text></TreeSlot>
	`;
	const app = await start(Moves, { TreeSlot: createTreeSlot(tree) });
	expect(await app.frame()).toBe("footer");
	app.exports.next();
	expect(await app.frame()).toBe("(mine)");
	expect(() => tree.mount("footer", {})()).not.toThrow();
});

it("goes with the renderer without a warning, and leaves the tree free", async () => {
	const { tree, errors } = treeWithErrors();
	const warn = vi.spyOn(console, "warn");
	const setup = await testRenderer(40, 4);
	tree.owner("a").claim({ append: "footer", render: () => After });
	const app = await render(Footer, {
		renderer: setup.renderer,
		props: { TreeSlot: createTreeSlot(tree) },
	});
	expect(await frameOf(setup)).toBe("[after]");
	setup.renderer.destroy();
	await app.unmount();
	expect(tree.resolution().placed.size).toBe(0);
	expect(errors).toEqual([]);
	expect(warn).not.toHaveBeenCalled();
	warn.mockRestore();
});

it("refuses the slots of a tree whose input is no object", () => {
	const tree = new SlotTree<SlotContent, { title: string }>();
	// @ts-expect-error -- a claim gets the input as props
	expect(createTreeSlot(tree)).toBeTypeOf("function");
});

it("shows and hides a slot and changes its claims in the same action", async () => {
	const Panel = svelte`
		<script>
			let { TreeSlot } = $props();
			let isShown = $state(false);
			export const toggle = () => (isShown = !isShown);
		</script>
		<TreeSlot path="root"><text>root</text>
			{#if isShown}<TreeSlot path="root.panel"><text>panel</text></TreeSlot>{/if}
		</TreeSlot>
	`;
	const One = svelte`<text>one</text>`;
	const tree = new SlotTree<SlotContent, { root: {}; "root.panel": {} }>();
	const app = await start(Panel, { TreeSlot: createTreeSlot(tree) });
	app.exports.toggle();
	const owner = tree.owner("plugin");
	owner.claim({ append: "root.panel", render: () => One });
	await expect.poll(app.frame).toBe("root\npanel\none");
	app.exports.toggle();
	tree.owner("other").claim({ prepend: "root.panel", render: () => One });
	// Without its slot, OpenTUI places a claim at the slot around it.
	await expect.poll(app.frame).toBe("root\none\none");
	app.exports.toggle();
	await expect.poll(app.frame).toBe("root\none\npanel\none");
});
