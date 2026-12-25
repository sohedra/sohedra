import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, expect, it } from "vitest";

import { checkDeadExports } from "../dead-exports.ts";

const folders: string[] = [];

afterEach(() => {
	for (const folder of folders.splice(0)) fs.rmSync(folder, { recursive: true, force: true });
});

it("follows a `#` import whose path repeats the wildcard", () => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-dead-exports-"));
	folders.push(root);
	const files = {
		"package.json": JSON.stringify({
			name: "@sohedra/primitives-core",
			imports: { "#parts/*": "./src/*/*.ts" },
		}),
		"src/switch/switch.ts": "export const used = 1;\nexport const unused = 2;\n",
		"tests/switch.test.ts": 'import { used } from "#parts/switch";\nused;\n',
	};
	for (const [file, source] of Object.entries(files)) {
		const target = path.join(root, "packages/primitives-core", file);
		fs.mkdirSync(path.dirname(target), { recursive: true });
		fs.writeFileSync(target, source);
	}

	expect(checkDeadExports(root)).toEqual([
		expect.stringContaining("nothing uses the export unused"),
	]);
});
