import { afterEach, describe, expect, it } from "@rstest/core";
import { flushSync, settled } from "svelte";
import { render } from "svelte/server";

import { mountOnBackground, treeText, unmountAll } from "../kit/kit-background.ts";
import { compiled, inAsyncMode } from "../kit/kit-compile.ts";
import type { CompileOptions, SourceFiles } from "../kit/kit-compile.ts";

afterEach(unmountAll);

const page = (markup: string, script = ""): SourceFiles => ({
	"Page.svelte": `<script>\n${script}\n</script>\n\n${markup}`,
});

async function serverMarkup(files: SourceFiles, options: CompileOptions = {}): Promise<string> {
	const { body } = await render(compiled(files, "server", options));
	return body;
}

async function serverError(files: SourceFiles): Promise<string> {
	try {
		await serverMarkup(files);
		return "";
	} catch (error) {
		return error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error);
	}
}

/** Lets resolved promises run and flushes what they changed. */
async function afterPromises(): Promise<void> {
	for (let turn = 0; turn < 3; turn++) {
		await new Promise((resolve) => setTimeout(resolve, 0));
		flushSync();
	}
}

describe("First frame: Svelte features the two copies write differently", () => {
	it("gives an empty dynamic text a node the server writes nothing for", async () => {
		const files = page("<text>{empty}</text>", 'const empty = "";');
		expect(treeText(mountOnBackground(files).root)).toBe('<text#2>""#3</text>');
		expect(await serverMarkup(files)).toBe("<!--[--><text></text><!--]-->");
	});

	it("writes HTML's boolean attribute names as present or absent, but not every one in a spread", async () => {
		const files = page(
			"<view hidden={true} disabled={false} shown={true} gone={false}></view><view {...spread}></view>",
			"const spread = { hidden: true, disabled: false, shown: true, gone: false };",
		);
		expect(treeText(mountOnBackground(files).root)).toBe(
			'<view#2 hidden="true" disabled="false" shown="true" gone="false"></view>' +
				'<view#3 hidden="true" disabled="false" shown="true" gone="false"></view>',
		);
		expect(await serverMarkup(files)).toBe(
			'<!--[--><view hidden="" shown="true" gone="false"></view>' +
				'<view hidden="" disabled="false" shown="true" gone="false"></view><!--]-->',
		);
	});

	it("runs $effect.pre inside the mount, $effect and onMount at the flush, and none on the server", async () => {
		const files = page(
			"<view>{#if a}<text>a</text>{/if}{#if b}<text>b</text>{/if}{#if c}<text>c</text>{/if}</view>",
			'import { onMount } from "svelte";\n' +
				"let a = $state(false); let b = $state(false); let c = $state(false);\n" +
				"$effect(() => { a = true; }); $effect.pre(() => { b = true; }); onMount(() => { c = true; });",
		);
		const { root } = mountOnBackground(files);
		expect(treeText(root)).toBe('<view#2><text#3>"b"#4</text></view>');
		flushSync();
		expect(treeText(root)).toBe(
			'<view#2><text#5>"a"#6</text><text#3>"b"#4</text><text#7>"c"#8</text></view>',
		);
		expect(await serverMarkup(files)).toBe(
			"<!--[--><view><!--[-1--><!--]--><!--[-1--><!--]--><!--[-1--><!--]--></view><!--]-->",
		);
	});

	it("marks an else-if branch by its index and an each's else as !", async () => {
		const files = page(
			"{#if n === 0}<text>0</text>{:else if n === 1}<text>1</text>{:else}<text>e</text>{/if}" +
				"{#each none as item}<text>{item}</text>{:else}<text>empty</text>{/each}",
			"const n = 1; const none = [];",
		);
		expect(await serverMarkup(files)).toBe(
			"<!--[--><!--[1--><text>1</text><!--]--><!--[!--><text>empty</text><!--]--><!--]-->",
		);
	});

	it("writes a boundary's pending snippet on the server, where the client mounts its content", async () => {
		const files = page(
			"<svelte:boundary><text>in</text>{#snippet pending()}<text>wait</text>{/snippet}</svelte:boundary>",
		);
		expect(treeText(mountOnBackground(files).root)).toBe('<text#2>"in"#3</text>');
		expect(await serverMarkup(files)).toBe("<!--[--><!--[!--><text>wait</text><!--]--><!--]-->");
	});

	it("attaches and binds at the flush, leaving the markup alike", async () => {
		const files = page(
			"<view bind:this={element} {@attach attach}><text>{seen.length}</text></view>",
			"let element = $state(null); const seen = []; const attach = (node) => { seen.push(node); };",
		);
		expect(treeText(mountOnBackground(files).root)).toBe('<view#2><text#3>"0"#4</text></view>');
		expect(await serverMarkup(files)).toBe("<!--[--><view><text>0</text></view><!--]-->");
	});

	it("gives createContext and getAbortSignal the same markup on both copies", async () => {
		const files = page(
			"<text>{theme} {aborted}</text>",
			'import { createContext, getAbortSignal } from "svelte";\n' +
				'const [get, set] = createContext(); set("dark"); const theme = get();\n' +
				"let aborted = $derived(getAbortSignal().aborted);",
		);
		expect(treeText(mountOnBackground(files).root)).toBe('<text#2>"dark false"#3</text>');
		expect(await serverMarkup(files)).toBe("<!--[--><text>dark false</text><!--]-->");
	});

	it("throws from fork on the server", async () => {
		const files = page(
			"<text>{n}</text>",
			'import { fork } from "svelte";\nlet n = $state(0);\nfork(() => { n = 1; });',
		);
		expect(await serverError(files)).toMatch(/lifecycle_function_unavailable/);
	});

	describe("with experimental async", () => {
		const async = { async: true };

		it("writes a top-level await resolved on the server; the client mounts nothing until it resolves, after settled()", async () => {
			const files = page(
				"<view><text>{await waited}</text><text>after</text></view>",
				'const waited = Promise.resolve("W");',
			);
			await inAsyncMode(async () => {
				const { root } = mountOnBackground(files, async);
				expect(treeText(root)).toBe("");
				await settled();
				flushSync();
				expect(treeText(root)).toBe("");
				await afterPromises();
				expect(treeText(root)).toBe('<view#2><text#3>"W"#4</text><text#5>"after"#6</text></view>');
				expect(await serverMarkup(files, async)).toBe(
					"<!--[--><view><text>W</text><text>after</text></view><!--]-->",
				);
			});
		});

		it("shows a boundary's pending snippet on both copies, and the content on the client later", async () => {
			const files = page(
				"<view><svelte:boundary><text>{await waited}</text>{#snippet pending()}<text>wait</text>{/snippet}</svelte:boundary><text>after</text></view>",
				'const waited = Promise.resolve("W");',
			);
			await inAsyncMode(async () => {
				const { root } = mountOnBackground(files, async);
				expect(treeText(root)).toBe(
					'<view#2><text#3>"wait"#4</text><text#5>"after"#6</text></view>',
				);
				await afterPromises();
				expect(treeText(root)).toBe('<view#2><text#7>"W"#8</text><text#5>"after"#6</text></view>');
				expect(await serverMarkup(files, async)).toBe(
					"<!--[--><view><!--[!--><text>wait</text><!--]--><text>after</text></view><!--]-->",
				);
			});
		});

		it("runs hydratable's function on the client: the server's value never reaches it", async () => {
			const files = page(
				"<text>{value} {calls}</text>",
				'import { hydratable } from "svelte";\nlet calls = 0;\nconst value = hydratable("key", () => { calls++; return "H"; });',
			);
			await inAsyncMode(async () => {
				expect(treeText(mountOnBackground(files, async).root)).toBe('<text#2>"H 1"#3</text>');
				expect(await serverMarkup(files, async)).toBe("<!--[--><text>H 1</text><!--]-->");
			});
		});
	});
});
