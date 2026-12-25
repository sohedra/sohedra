import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { expect, it, onTestFinished, vi } from "vitest";

import { readCompilerOptions } from "../../src/build/svelte-options.ts";

function folderWith(name: string, text: string): string {
	const folder = mkdtempSync(path.join(tmpdir(), "sohedra-opentui-config-"));
	onTestFinished(() => rmSync(folder, { recursive: true, force: true }));
	writeFileSync(path.join(folder, name), text);
	return folder;
}

it("reads the compiler options of a config in JavaScript or TypeScript", async () => {
	const text = "export default { compilerOptions: { preserveComments: true } };";
	for (const name of ["svelte.config.js", "svelte.config.ts", "svelte.config.mjs"]) {
		const options = await readCompilerOptions(folderWith(name, text));
		expect(options).toEqual({ preserveComments: true });
	}
});

it("has no options without a config, or from one without any", async () => {
	expect(await readCompilerOptions(folderWith("other.js", ""))).toEqual({});
	expect(await readCompilerOptions(folderWith("svelte.config.mjs", "export default {};"))).toEqual(
		{},
	);
});

it("refuses a config that exports nothing", async () => {
	const folder = folderWith("svelte.config.mjs", "export const config = {};");
	await expect(readCompilerOptions(folder)).rejects.toMatchObject({ code: "svelte_config" });
});

it("warns of preprocessors for scripts and markup, which do not run", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	onTestFinished(() => warn.mockRestore());
	const forCss = "export default { preprocess: [{ style() {} }] };";
	await readCompilerOptions(folderWith("svelte.config.mjs", forCss));
	expect(warn).not.toHaveBeenCalled();
	const forScripts = "export default { preprocess: { script() {} } };";
	await readCompilerOptions(folderWith("svelte.config.mjs", forScripts));
	expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("preprocessors"));
});
