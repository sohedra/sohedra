import { flushSync } from "svelte";
import { expect, it, vi } from "vitest";

import { render } from "../../../src/index.ts";
import { start, testRenderer } from "../../helpers/app.ts";

const Mistakes = svelte`
<script>
	let { late = false } = $props();
	let isShown = $state(!late);
	export function show() { isShown = true; }
</script>
<text>before</text>
{#if isShown}
	<svelte:boundary>
		<box><text>beside</text><input value={{ not: "text" }} /></box>
		{#snippet failed(error)}<text>caught</text>{/snippet}
	</svelte:boundary>
{/if}
<text>after</text>
`;

it("a boundary catches the error of an element inside it when the app starts", async () => {
	const app = await start(Mistakes);
	expect(await app.frame()).toBe("before\ncaught\nafter");
});

it("a boundary catches the error of an element that comes later", async () => {
	const app = await start(Mistakes, { late: true });
	expect(await app.frame()).toBe("before\nafter");
	app.exports.show();
	expect(await app.frame()).toBe("before\ncaught\nafter");
});

it("the nearest boundary with something to show for an error gets it", async () => {
	const errors: unknown[] = [];
	const Nested = svelte`
		<script>let { onerror } = $props();</script>
		<svelte:boundary {onerror}>
			<svelte:boundary>
				{#snippet inside()}<box />{/snippet}
				<text>x</text><select>{@render inside()}</select>
			</svelte:boundary>
		</svelte:boundary>
	`;
	const app = await start(Nested, { onerror: (error: unknown) => errors.push(error) });
	flushSync();
	expect(errors).toEqual([expect.objectContaining({ code: "nothing_inside" })]);
	expect(await app.frame()).toBe("");
});

it("an element's error without a boundary rejects render, and leaves the renderer empty", async () => {
	const setup = await testRenderer();
	const Broken = svelte`<text>x</text><input value={{ not: "text" }} />`;
	await expect(render(Broken, { renderer: setup.renderer })).rejects.toThrow(
		"replace is not a function",
	);
	expect(setup.renderer.root.getChildren()).toEqual([]);
});

it("an error in what a boundary shows for an error goes to the next one", async () => {
	const Failing = svelte`
		<script>
			let isShown = $state(false);
			export const show = () => (isShown = true);
		</script>
		{#if isShown}
			<svelte:boundary>
				<svelte:boundary>
					<input value={{ not: "text" }} />
					{#snippet failed()}<text>inner</text><input value={{ not: "text" }} />{/snippet}
				</svelte:boundary>
				{#snippet failed()}<text>outer</text>{/snippet}
			</svelte:boundary>
		{/if}
	`;
	const app = await start(Failing);
	app.exports.show();
	expect(await app.frame()).toBe("outer");
});

it("a boundary that is reset and fails again shows only its error", async () => {
	const Resets = svelte`
		<script>
			let retry;
			export const reset = () => retry();
		</script>
		<svelte:boundary onerror={(error, reset) => (retry = reset)}>
			<text>content</text><input value={{ not: "text" }} />
			{#snippet failed()}<text>failed</text>{/snippet}
		</svelte:boundary>
	`;
	const app = await start(Resets);
	app.exports.reset();
	expect(await app.frame()).toBe("failed");
});

it("the effects of a component whose element failed do not outlive it", async () => {
	const log: string[] = [];
	const Late = svelte`
		<script>
			let { log } = $props();
			let isShown = $state(false);
			export const show = () => (isShown = true);
			const running = () => {
				log.push("start");
				return () => log.push("end");
			};
		</script>
		{#if isShown}
			<svelte:boundary>
				<box {@attach running} /><input value={{ not: "text" }} />
				{#snippet failed()}<text>failed</text>{/snippet}
			</svelte:boundary>
		{/if}
	`;
	const app = await start(Late, { log });
	app.exports.show();
	expect(await app.frame()).toBe("failed");
	expect(log.filter((entry) => entry === "start")).toHaveLength(
		log.filter((entry) => entry === "end").length,
	);
});

it.each(["push", "unshift"])(
	"a new row of a list shows its own error, added by %s",
	async (add) => {
		const Rows = svelte`
		<script>
			let { onerror } = $props();
			let rows = $state(["one"]);
			export const add = (how, row) => rows[how](row);
		</script>
		{#each rows as row}
			<svelte:boundary {onerror}>
				<input value={row} /><text>beside</text>
				{#snippet failed()}<text>failed</text>{/snippet}
			</svelte:boundary>
		{/each}
	`;
		const onerror = vi.fn();
		const app = await start(Rows, { onerror });
		app.exports.add(add, { not: "text" });
		const rows = ["one\nbeside", "failed"];
		expect(await app.frame()).toBe((add === "push" ? rows : rows.toReversed()).join("\n"));
		expect(onerror).toHaveBeenCalledOnce();
	},
);
