import { expect, it } from "@rstest/core";
import { compile } from "svelte/compiler";

import { defineConfig } from "../../src/build/svelte-config.ts";

/** The codes of what Svelte warns of, as an editor shows it. */
function warnedWith(config: ReturnType<typeof defineConfig>, component: string): string[] {
	return compile(component, config.compilerOptions ?? {}).warnings.map(({ code }) => code);
}

const MAIN_THREAD_TAP = `<view main-thread:ontap={() => {}}></view>`;

it("checks a component as the build compiles it", () => {
	expect(warnedWith({}, MAIN_THREAD_TAP)).toEqual(["attribute_illegal_colon"]);
	expect(warnedWith(defineConfig(), MAIN_THREAD_TAP)).toEqual([]);
	expect(warnedWith(defineConfig(), `<view other:name="a"></view>`)).toEqual([
		"attribute_illegal_colon",
	]);
	expect(() => warnedWith(defineConfig(), `<input bind:value={a} />`)).toThrow("bind:");
});

it("keeps the app's own options", () => {
	const preprocess = { name: "mine" };
	const config = defineConfig({
		preprocess,
		compilerOptions: { warningFilter: () => false, experimental: { async: true } },
	});
	expect(config.preprocess).toBe(preprocess);
	expect(config.compilerOptions?.experimental?.async).toBe(true);
	expect(warnedWith(config, `<view other:name="a"></view>`)).toEqual([]);
});
