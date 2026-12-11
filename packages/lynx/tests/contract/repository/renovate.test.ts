import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "@rstest/core";

import { BINDINGS } from "../../../../../scripts/platforms.ts";
import { checkRenovate } from "../../../../../scripts/renovate.ts";

const REPO = path.resolve(import.meta.dirname, "../../../../..");
const folders: string[] = [];

afterEach(() => {
	for (const folder of folders.splice(0)) fs.rmSync(folder, { recursive: true, force: true });
});

/**
 * A repository whose Renovate peer rule for @sohedra/lynx lists `names` and whose Lynx binding has
 * `peers`; every other binding is there too, with no peers.
 */
function repository(names: string[], peers: Record<string, string>): string {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-renovate-"));
	folders.push(root);
	const rule = { matchFileNames: ["packages/lynx/package.json"], matchPackageNames: names };
	fs.mkdirSync(path.join(root, ".github"));
	fs.writeFileSync(
		path.join(root, ".github/renovate.json"),
		JSON.stringify({ packageRules: [{ matchDepTypes: ["devDependencies"] }, rule] }),
	);
	for (const { folder } of BINDINGS) {
		fs.mkdirSync(path.join(root, folder), { recursive: true });
		fs.writeFileSync(
			path.join(root, folder, "package.json"),
			JSON.stringify({ peerDependencies: folder === "packages/lynx" ? peers : {} }),
		);
	}
	return root;
}

describe("Renovate's peer list", () => {
	it("passes when it names each peer of @sohedra/lynx", () => {
		const root = repository(["vite", "jsdom"], { jsdom: "^31.0.1", vite: "^8.3.8" });
		expect(checkRenovate(root)).toEqual([]);
	});

	it("names a peer it is missing, and one that is no longer a peer", () => {
		const [problem, ...rest] = checkRenovate(repository(["jsdom", "vitest"], { vite: "^8.3.8" }));
		expect(rest).toEqual([]);
		expect(problem).toContain("missing: vite;");
		expect(problem).toContain("not peers: jsdom, vitest)");
	});

	it("holds in this repository", () => {
		expect(checkRenovate(REPO)).toEqual([]);
	});
});
