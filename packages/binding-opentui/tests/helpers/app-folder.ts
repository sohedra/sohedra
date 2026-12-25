import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll } from "vitest";

import { packageFolder } from "./processes.ts";

/** What an app has installed besides the binding. */
const INSTALLED = ["svelte", "@opentui/core", "vite"];

export function writeFiles(folder: string, files: Record<string, string>): void {
	for (const [name, text] of Object.entries(files)) {
		const file = path.join(folder, name);
		mkdirSync(path.dirname(file), { recursive: true });
		writeFileSync(file, text);
	}
}

/** A folder of its own with an app's `files` and what it has installed, until the file's tests end. */
export function appFolder(
	files: Record<string, string>,
	{ withoutBinding = false }: { withoutBinding?: boolean } = {},
): string {
	const folder = realpathSync(mkdtempSync(path.join(tmpdir(), "sohedra-opentui-")));
	afterAll(() => rmSync(folder, { recursive: true, force: true }));
	writeFiles(folder, files);
	const modules = path.join(folder, "node_modules");
	mkdirSync(path.join(modules, "@sohedra"), { recursive: true });
	mkdirSync(path.join(modules, "@opentui"), { recursive: true });
	if (!withoutBinding) {
		symlinkSync(packageFolder, path.join(modules, "@sohedra/svelte-opentui"), "junction");
	}
	for (const name of INSTALLED) {
		const installed = realpathSync(path.join(packageFolder, "node_modules", name));
		symlinkSync(installed, path.join(modules, name), "junction");
	}
	return folder;
}
