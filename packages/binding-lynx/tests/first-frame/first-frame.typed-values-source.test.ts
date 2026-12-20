import { rspack } from "@rsbuild/core";
import { afterEach, describe, expect, it } from "@rstest/core";
import { render } from "svelte/server";

import { typedValuesSource } from "../../src/build/attributes.ts";
import { ROOT_ID } from "../../src/elements/ops.ts";
import { drawnOps, readMarkup } from "../../src/first-frame/markup.ts";
import { mountOnBackground, unmountAll } from "../kit/kit-background.ts";
import { compiled, compiledCode } from "../kit/kit-compile.ts";
import type { SourceFiles } from "../kit/kit-compile.ts";
import { drawnBy, handlersOf } from "../kit/kit-drawn.ts";

afterEach(unmountAll);

const TAG = "\uE000";

/** The attributes of the page's first element on each thread: drawn from markup, and mounted. */
async function bothThreads(files: SourceFiles): Promise<[unknown, unknown]> {
	const mounted = drawnBy([...mountOnBackground(files, { asBuilt: true }).ops]);
	unmountAll();
	const { body } = await render(compiled(files, "server", { asBuilt: true }));
	const read = drawnBy(drawnOps(readMarkup(body, ROOT_ID + 1).root));
	const attributes = (engine: typeof read): unknown => {
		const [first] = engine.inspect(engine.page).children;
		return {
			class: first?.classes,
			style: first?.styles,
			...Object.fromEntries(first?.attributes ?? []),
		};
	};
	return [attributes(read), attributes(mounted)];
}

const page = (markup: string, script = ""): SourceFiles => ({
	"Page.svelte": `<script>\n${script}\n</script>\n\n${markup}`,
});

/** Whether `copy` gives an element the component's scoped class. */
function scoped(files: SourceFiles, copy: "client" | "server"): boolean {
	return compiledCode(files, copy).includes("svelte-");
}

function edited(source: string): string {
	return typedValuesSource(new rspack.sources.RawSource(source), "x").source().toString();
}

describe("The server copy's tagged values", () => {
	it("are imported after a script's tag that has a `>` in its generics", () => {
		const tag = `<script lang="ts" generics="T extends Array<number>">`;
		expect(edited(`${tag}let a: T;</script><view title={a} />`)).toContain(`${tag}import {`);
	});

	it("keep numbers, booleans, objects and strings that start with the tag", async () => {
		const [read, mounted] = await bothThreads(
			page(
				`<list span-count={2} flag={true} off={false} item={{ a: [1] }} name={tagged} label={"2"} gone={null}></list>`,
				`const tagged = "${TAG}x";`,
			),
		);

		expect(read).toEqual(mounted);
		expect(read).toMatchObject({ "span-count": 2, off: false, item: { a: [1] }, name: `${TAG}x` });
	});

	it("keep a boolean on one of HTML's boolean names, which Svelte's server writes as present", async () => {
		const [read, mounted] = await bothThreads(
			page(
				`<input disabled={false} hidden={true} checked={1} {loop} muted="" />`,
				"const loop = false;",
			),
		);

		expect(read).toEqual(mounted);
		expect(read).toMatchObject({ disabled: false, hidden: true, checked: 1, loop: false });
	});

	it("keep a spread's values, boolean names and attributes after it included", async () => {
		const [read, mounted] = await bothThreads(
			page(
				`<view {...rest} hidden={false} span-count={3}></view>`,
				`const rest = { hidden: true, disabled: false, "span-count": 2, action: () => {} };`,
			),
		);

		expect(read).toEqual(mounted);
	});

	it("leave class and style as Svelte writes them, and keep text with values in it", async () => {
		const [read, mounted] = await bothThreads(
			page(
				`<view class={["a", on && "b"]} style={"color: red"} title="n\`\${2}\\{2}{null}" label="{3}" icon="${TAG}" alt='a "b" &lt;' {...{ name: "${TAG}x {1}" }}></view>`,
				"const on = true;",
			),
		);

		expect(read).toEqual(mounted);
		expect(read).toMatchObject({
			title: "n`$2\\2",
			label: 3,
			icon: TAG,
			alt: 'a "b" <',
			name: `${TAG}x {1}`,
		});
	});

	it("keep quotes and entities in text, and a class that is only the tag", async () => {
		const [read, mounted] = await bothThreads(
			page(`<list alt='a "b" &lt; &#123;' icon="${TAG}" empty="" class="${TAG}" />`),
		);

		expect(read).toEqual(mounted);
		expect(read).toMatchObject({ alt: 'a "b" < {', icon: TAG, empty: "", class: TAG });
	});

	it.each(["ontap", 'ontap="f"', 'ontap="{f} x"'])(
		"leave %s to Svelte, which refuses it in both copies",
		(handler) => {
			const files = page(`<view ${handler}></view>`, "const f = () => {};");
			expect(() => compiledCode(files, "client")).toThrow("attribute_invalid_event_handler");
			expect(() => compiledCode(files, "server")).toThrow("attribute_invalid_event_handler");
		},
	);

	it("keep the case of names, which Svelte's server lowers on most elements", async () => {
		const [read, mounted] = await bothThreads(
			page(`<list spanCount={2} itemKey="k" {...{ rowGap: 1 }}></list>`),
		);

		expect(read).toEqual(mounted);
		expect(read).toMatchObject({ spanCount: 2, itemKey: "k", rowGap: 1 });
	});

	it.each(["scroll-view", "textarea", 'svelte:element this={"list"}'])(
		"make an attribute without a value true on both threads, on <%s>",
		async (element) => {
			const [read, mounted] = await bothThreads(
				page(`<${element} enable-scroll value disabled />`),
			);

			expect(read).toEqual(mounted);
			expect(read).toMatchObject({ "enable-scroll": true, disabled: true });
		},
	);

	it("flag each handler the client listens with, null ones written on the element included", async () => {
		const files = page(
			`<view ontap={f} onimageTap={f} onscrollcapture={f} ontouchstart={null} title={f}>` +
				`<list ontap="{f}" {...{ onscroll: f, ontouchend: null }} ontouchstart={null} />` +
				`<svelte:element this={"view"} ontap={f} ontouchstart={null} /></view>`,
			"const f = () => {};",
		);
		const listened = handlersOf(mountOnBackground(files, { asBuilt: true }).ops);
		const { body } = await render(compiled(files, "server", { asBuilt: true }));

		expect(handlersOf(drawnOps(readMarkup(body, ROOT_ID + 1).root))).toEqual(listened);
		expect(listened).toContain("2:bindEvent:imageTap");
		expect(listened).toContain("2:capture-bind:scroll");
		expect(listened).toContain("2:bindEvent:touchstart");
		expect(listened).not.toContain("3:bindEvent:touchstart");
	});

	it("give an element the scoped class where the client does, for CSS that selects by attribute", () => {
		const selectors = [
			"#s",
			"[disabled]",
			'[item-key="s"]',
			'[item-key^="s"]',
			"[spanCount]",
			".s",
		];
		const attributes = ["s", "zzz"].flatMap((text) => [
			...["id", "disabled", "item-key", "spanCount"].flatMap((name) => [
				`${name}="${text}"`,
				`${name}={on ? "${text}" : "t"}`,
				`${name}="${text}{on}"`,
				name,
			]),
			`class="${text}"`,
		]);
		for (const selector of selectors) {
			for (const attribute of attributes) {
				const files = page(
					`<list ${attribute} />\n<style>${selector} { color: red; }</style>`,
					"let { on } = $props();",
				);
				const where = `${selector} ${attribute}`;
				expect([where, scoped(files, "server")]).toEqual([where, scoped(files, "client")]);
			}
		}
	});

	it("reach an element Svelte makes at run time, and no component's props", async () => {
		const files = {
			"C0.svelte": `<script>\nlet { count } = $props();\n</script>\n\n<view title={typeof count}></view>`,
			"Page.svelte": `<script>\nimport C0 from "./C0.svelte";\n</script>\n\n<svelte:element this={"view"} span-count={2}></svelte:element><C0 count={2} />`,
		};
		const mounted = drawnBy([...mountOnBackground(files, { asBuilt: true }).ops]);
		unmountAll();
		const { body } = await render(compiled(files, "server", { asBuilt: true }));
		const read = drawnBy(drawnOps(readMarkup(body, ROOT_ID + 1).root));

		expect(read.markup()).toBe(mounted.markup());
		expect(read.markup()).toBe('<view span-count=2></view><view title="number"></view>');
	});

	it("imports what it uses, into a TypeScript script or a new one", () => {
		const into = edited('<script lang="ts">\nlet n: number = 2;\n</script>\n<view a={n}></view>');
		const added = edited("<view a={2}></view>");

		expect(into).toContain(
			'<script lang="ts">import { typed as __sohedra_typed, typedAttributes as __sohedra_typedAttributes, handlerFlag as __sohedra_handlerFlag } from "x";',
		);
		expect(added.startsWith("<script>import {")).toBe(true);
		expect(edited('<view class="a"></view>')).toBe('<view class="a"></view>');
	});
});
