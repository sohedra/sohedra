import { describe, expect, it } from "@rstest/core";

import { page as wholePage } from "../../src/background/page/current-page.ts";
import { drawnPage, pageOf } from "../helpers/app-page.ts";

const ON = `import { on } from "svelte/events";`;
const HEARS = `${ON}\n$effect(() => { if (shown) return on(page, "tap", () => log("page"), { capture: true }); });`;
const NESTED = `<view id="a" oncatchtap={() => log("a")} />`;

function heardBy(): { heard: string[]; log: (text: string) => void } {
	const heard: string[] = [];
	return { heard, log: (text) => heard.push(text) };
}

describe("The page", () => {
	it("hears an element's event before the element, until the effect ends", () => {
		const { heard, log } = heardBy();
		const page = pageOf(NESTED, HEARS, { shown: true, log });
		page.tap("a");
		expect(heard).toEqual(["page", "a"]);

		page.update({ shown: false });
		page.tap("a");
		expect(heard).toEqual(["page", "a", "a"]);
		expect(page.errors).toEqual([]);
	});

	it("hears what bubbles up, also from what `mount` mounted", () => {
		const { heard, log } = heardBy();
		const page = pageOf(
			"",
			`${ON}\nimport Layer from "./Layer.svelte";
			$effect(() => on(page, "tap", () => log("page")));
			$effect(() => { mount(Layer, { props: { log } }); });`,
			{ log },
			{
				files: {
					"Layer.svelte": `<script>const { log } = $props();</script><view id="layer" ontap={() => log("layer")} />`,
				},
			},
		);
		page.tap("layer");
		expect(heard).toEqual(["layer", "page"]);
	});

	it("is the event's currentTarget as an element with the page in it", () => {
		const held: boolean[] = [];
		const page = pageOf(
			`<view id="a" bind:this={a} />`,
			`${ON}\nlet { hold } = $props();\nlet a = $state.raw();
			$effect(() => on(page, "tap", (event) => hold(event.currentTarget.contains(a))));`,
			{ hold: (value: boolean) => held.push(value) },
		);
		page.tap("a");
		expect(held).toEqual([true]);
	});

	it("hears once the background has the first frame", async () => {
		const { heard, log } = heardBy();
		const page = drawnPage(NESTED, HEARS, { shown: true, log });
		await page.takenOver();
		page.tap("a");
		expect(heard).toEqual(["page", "a"]);
	});

	it("keeps, over a reload, only the listeners the app still has", () => {
		const { heard, log } = heardBy();
		const page = pageOf(
			`<view id="a" ontap={() => log("a")} />`,
			`${ON}\n$effect(() => { if (shown) return on(page, "catchtap", () => log("caught"), { capture: true }); });`,
			{
				shown: true,
				log,
			},
		);
		const always = (): number => heard.push("always");
		wholePage.addEventListener("tap", always);
		page.props["shown"] = false;
		page.threads.reload();
		page.tap("a");
		expect(heard).toEqual(["a", "always"]);

		wholePage.removeEventListener("tap", always);
		page.update({});
		page.tap("a");
		expect(heard).toEqual(["a", "always", "a"]);
	});

	it("keeps a listener given before the page starts", () => {
		const { heard, log } = heardBy();
		const page = pageOf(NESTED, "", { log }, { startsLate: true });
		wholePage.addEventListener("tap", () => heard.push("page"), { capture: true });
		page.threads.startBackground();
		page.update({});
		page.tap("a");
		expect(heard).toEqual(["page", "a"]);
	});
});
