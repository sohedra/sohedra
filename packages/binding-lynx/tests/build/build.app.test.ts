import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { BundlePage } from "../kit/kit-bundle.ts";

/** What the encoder got of a page. */
interface Encoded {
	readonly lepusCode: { readonly root: string; readonly lepusChunk: object };
	readonly manifest: Readonly<Record<string, string>>;
}

describe.each(["production", "development"])("A %s build of an app", (mode) => {
	let dir = "";
	let encoded: Encoded;

	beforeAll(async () => {
		dir = fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-build-"));
		const output = path.join(dir, "dist");
		const { stdout } = await promisify(execFile)(
			process.execPath,
			["tests/build/build-app.ts", mode, output],
			{
				cwd: path.resolve(import.meta.dirname, "../.."),
				env: { ...process.env, NODE_ENV: mode },
			},
		);
		expect(stdout).not.toContain("warn");
		expect(fs.statSync(path.join(output, "main.lynx.bundle")).size).toBeGreaterThan(0);
		// Boundary: `build-app.ts` wrote the encoder's options there.
		encoded = JSON.parse(fs.readFileSync(`${output}.json`, "utf8")) as Encoded;
	}, 60_000);

	afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

	it("gives each thread one script", () => {
		expect(encoded.lepusCode.lepusChunk).toEqual({});
		expect(Object.keys(encoded.manifest).sort()).toEqual([
			"/.lynx/main/background.js",
			"/app-service.js",
		]);
	});

	it("shows the first frame, then what a tap changes", async () => {
		const page = new BundlePage();
		page.run({
			mainThread: encoded.lepusCode.root,
			background: encoded.manifest["/.lynx/main/background.js"] ?? "",
		});
		const first = page.firstFrame;
		const made = page.engine.made;

		expect(first).toContain("Count: 0");
		expect(first).toContain("flatten=true");
		expect(page.engine.markup()).toBe(first);
		expect(page.reported).toEqual([]);

		page.send("counter", "tap", {});
		await expect.poll(() => page.engine.markup()).toBe(first.replace("Count: 0", "Count: 1"));

		expect(page.engine.made).toBe(made);
		expect(page.reported).toEqual([]);
	});
});
