import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import type { Plugin } from "vitest/config";

const TEMPLATE = /\bsvelte`([^`]*)`/g;
/** The test's file, the component's place in it, and its hash, for Vitest's cache of modules. */
const FILE = /^(.+)\.inline-(\d+)-\w+\.svelte$/;

/**
 * Lets a test hold its component: svelte`<text>hi</text>` is the component of that source. Its
 * relative imports start at the test's folder.
 */
export function inlineComponents(): Plugin {
	let root = "";
	return {
		name: "inline-svelte-components",
		enforce: "pre",
		configResolved(config) {
			root = config.root;
		},
		resolveId(id, importer) {
			if (!FILE.test(id) || id.startsWith(root)) return FILE.test(id) ? id : null;
			// From Vitest's cache the import comes back as a path from the root, `/tests/…`.
			const from = id.startsWith("/") ? root : path.dirname(importer!);
			return path.join(from, id);
		},
		load(id) {
			const [, test, index] = FILE.exec(id) ?? [];
			if (test === undefined) return null;
			const sources = [...readFileSync(`${test}.test.ts`, "utf8").matchAll(TEMPLATE)];
			return sources[Number(index)]![1]!;
		},
		transform(code, id) {
			if (!id.endsWith(".test.ts")) return null;
			const test = path.basename(id, ".test.ts");
			const imports: string[] = [];
			const replaced = code.replace(TEMPLATE, (_template, source: string) => {
				const index = imports.length;
				const hash = createHash("sha256").update(source).digest("hex").slice(0, 8);
				imports.push(`import Inline${index} from "./${test}.inline-${index}-${hash}.svelte";`);
				return `Inline${index}`;
			});
			return imports.length === 0 ? null : { code: imports.join("") + replaced, map: null };
		},
	};
}
