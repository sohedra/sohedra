import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

const folder = path.join(import.meta.dirname, "fixtures/types");
const svelteCheck = path.resolve(
	import.meta.dirname,
	"../../node_modules/svelte-check/bin/svelte-check",
);

const COMMENT_START = "<!-- ";
const COMMENT_END = " -->";

/** What svelte-check says of the fixtures: the errors by file, and by their line in it. */
function check(): Map<string, Map<number, string>> {
	const { stdout } = spawnSync(
		process.execPath,
		[
			svelteCheck,
			`--workspace=${folder}`,
			`--tsconfig=${path.join(folder, "tsconfig.json")}`,
			"--diagnostic-sources=js",
			"--threshold=error",
			"--output=machine-verbose",
		],
		{ encoding: "utf8" },
	);
	expect(stdout).toContain("COMPLETED");
	const files = new Map<string, Map<number, string>>();
	for (const [, json] of stdout.matchAll(/^\d+ (\{.*\})$/gm)) {
		// Boundary: the lines of `machine-verbose` are JSON, as svelte-check's README says.
		const error = JSON.parse(json!) as {
			filename: string;
			start: { line: number };
			message: string;
		};
		const errors = files.get(error.filename) ?? new Map<number, string>();
		files.set(error.filename, errors);
		errors.set(error.start.line + 1, error.message);
	}
	return files;
}

/** The comments of the fixture: each is a part of the error of the line below it. */
function expectedErrors(file: string): Map<number, string> {
	const lines = readFileSync(path.join(folder, file), "utf8").split("\n");
	const errors = new Map<number, string>();
	for (const [index, line] of lines.entries()) {
		if (line.startsWith(COMMENT_START) && line.endsWith(COMMENT_END)) {
			errors.set(index + 2, line.slice(COMMENT_START.length, -COMMENT_END.length));
		}
	}
	return errors;
}

it("svelte-check takes the options as OpenTUI names them, and refuses others by name", () => {
	const { "Wrong.svelte": wrong, ...others } = Object.fromEntries(check());
	expect(others).toEqual({});
	const expected = expectedErrors("Wrong.svelte");
	expect([...wrong!.keys()]).toEqual([...expected.keys()]);
	for (const [line, message] of expected) {
		expect(wrong!.get(line), `Wrong.svelte:${line}`).toContain(message);
	}
}, 60_000);
