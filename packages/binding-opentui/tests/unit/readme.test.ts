import { readFileSync } from "node:fs";

import { expect, it } from "vitest";

import { compileFile } from "../../src/build/compile.ts";

const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");
const samples = [...readme.matchAll(/```svelte\n(.*?)```/gs)].map((match) => match[1]!);

it.each(samples)("a component of the README compiles: %#", (sample) => {
	expect(() => compileFile(sample, { filename: "Sample.svelte" })).not.toThrow();
});
