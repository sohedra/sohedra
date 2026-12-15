// A web build beside the Lynx one: the engine that the binding registers leaves it as it is.

import fs from "node:fs";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "@rstest/core";

import { buildApp, cleanBuild } from "../build-app.ts";
import type { AppBuild } from "../build-app.ts";

describe("a web environment beside the Lynx one", () => {
	let build: AppBuild;

	beforeAll(async () => {
		build = await buildApp("env", {
			files: {
				"web.ts": `import("./later.ts").then(({ later }) => console.log(later));\n`,
				"later.ts": `export const later = "web-later";\n`,
			},
			rsbuild: {
				source: { entry: {} },
				environments: {
					lynx: { source: { entry: { main: "./index.ts" } } },
					web: { source: { entry: { site: "./web.ts" } } },
				},
			},
		});
	}, 180_000);
	afterAll(() => cleanBuild(build));

	it("builds as plain web, with its import() in a chunk", () => {
		expect(build.error + build.messages).toBe("");
		const files = fs.readdirSync(path.join(build.dist, "out"), { recursive: true }).map(String);
		expect(files.filter((file) => file.endsWith(".bundle"))).toEqual(["main.lynx.bundle"]);
		const later = files.filter(
			(file) =>
				file.endsWith(".js") &&
				fs.readFileSync(path.join(build.dist, "out", file), "utf8").includes("web-later"),
		);
		expect(later).toHaveLength(1);
		expect(later[0]).toContain("async");
	});
});
