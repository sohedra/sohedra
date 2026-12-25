import fs from "node:fs";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { COUNTER, TestApp } from "../helpers/test-app.ts";

describe.each(["production", "development"] as const)("A %s build of an app", (mode) => {
	const app = new TestApp(COUNTER);
	let printed = "";

	beforeAll(async () => {
		printed = await app.build(mode);
	});

	afterAll(() => app.remove());

	it("writes the bundle, without a warning", () => {
		expect(printed).not.toContain("warn");
		expect(fs.statSync(path.join(app.output, "main.lynx.bundle")).size).toBeGreaterThan(0);
	});

	it("gives each thread one script", () => {
		// Boundary: `build-app.ts` wrote the encoder's options there.
		const { lepusCode, manifest } = JSON.parse(app.encoded) as {
			readonly lepusCode: { readonly lepusChunk: object };
			readonly manifest: object;
		};
		expect(lepusCode.lepusChunk).toEqual({});
		expect(Object.keys(manifest).sort()).toEqual(["/.lynx/main/background.js", "/app-service.js"]);
	});

	it("warns of markup that Lynx ignores only in development", () => {
		const { background } = app.scripts;
		const texts = ["hears nothing", "doesn't show", "takes only a gesture", "use a <list>"];
		const written = texts.filter((text) => background.includes(text));
		expect(written).toEqual(mode === "development" ? texts : []);
	});

	it("shows the first frame, then what a tap changes", async () => {
		const page = app.openPage();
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

describe("A build of an app that lists Lynx's plugin itself", () => {
	const app = new TestApp(COUNTER);
	let plain = "";

	beforeAll(async () => {
		await app.build();
		plain = app.encoded;
	});

	afterAll(() => app.remove());

	it.each(["before", "after"])("follows its options when it is %s ours", async (own) => {
		await app.build("production", { OWN_LYNX: own });
		expect(app.encoded).toBe(plain);
		expect(fs.existsSync(path.join(app.output, "own/main.bundle"))).toBe(true);
	});
});
