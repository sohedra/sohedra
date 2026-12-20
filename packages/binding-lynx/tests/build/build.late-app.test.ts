import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, expect, it } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";

let dir = "";
let page: BundlePage;

beforeAll(async () => {
	dir = fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-late-app-"));
	const output = path.join(dir, "dist");
	const app = path.join(import.meta.dirname, "late-app");
	await promisify(execFile)(
		process.execPath,
		["tests/build/build-app.ts", "production", output, app],
		{
			cwd: path.resolve(import.meta.dirname, "../.."),
			env: { ...process.env, NODE_ENV: "production" },
		},
	);
	// Boundary: `build-app.ts` wrote the encoder's options there.
	const { lepusCode, manifest } = JSON.parse(fs.readFileSync(`${output}.json`, "utf8")) as {
		readonly lepusCode: { readonly root: string };
		readonly manifest: Readonly<Record<string, string>>;
	};
	page = new BundlePage();
	page.run({
		mainThread: lepusCode.root,
		background: manifest["/.lynx/main/background.js"] ?? "",
	});
}, 60_000);

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

// The tests below go on with this page one after the other.
it("takes over the first frame when the background calls mountPage late", async () => {
	expect(page.firstFrame).toContain("Count: 0");
	page.send("counter", "tap", {});
	await expect.poll(() => page.engine.markup()).toContain("Count: 1");
	expect(page.reported).toEqual([]);
});

it("reports what a teardown throws at a reload, and shows the new mount", async () => {
	page.reload();
	await expect.poll(() => page.reported.map(String)).toEqual(["Error: The teardown threw."]);
	expect(page.engine.markup()).toContain("Count: 0");
});
