import path from "node:path";

import { describe, expect, it } from "vitest";

import { BUN, NODE, packageFolder, run } from "../helpers/processes.ts";

const fixture = (file: string): string => path.join(packageFolder, "tests/e2e/fixtures", file);

const FRAMES = `┌──────────────────┐
│Count: 1          │
│- a               │
│- b               │
│Hello world       │
└──────────────────┘
---
┌──────────────────┐
│Count: 2          │
│- a               │
│- b               │
│- c               │
│Hello world       │
└──────────────────┘
`;

describe.each([NODE, BUN])("on $name", ({ command, args }) => {
	it.runIf(command)(
		"a component renders, updates and unmounts",
		() => {
			const result = run(command!, [...args, fixture("app/main.ts")]);
			expect(result).toEqual({ status: 0, stdout: FRAMES, errors: [] });
		},
		30_000,
	);

	it.runIf(command).each([
		{ ending: "unmounting", flags: [] },
		{ ending: "its renderer being destroyed", flags: ["--destroy"] },
		{ ending: "a component that throws while it starts", flags: ["--throw"] },
	])(
		"an app on a real terminal renderer ends by $ending, and the process exits",
		({ flags }) => {
			const result = run(command!, [...args, fixture("app/cli.ts"), ...flags]);
			expect(result).toMatchObject({ status: 0, errors: [] });
		},
		30_000,
	);

	it.runIf(command)(
		"runs Svelte's development build, whose errors carry their code",
		() => {
			const result = run(command!, [...args, fixture("dev/main.ts")]);
			expect(result).toMatchObject({ stdout: "state_unsafe_mutation\n", errors: [] });
		},
		30_000,
	);
});

describe("an app started the wrong way", () => {
	it.runIf(BUN.command)("on Node.js with Bun's loader, or the reverse, says which to use", () => {
		const file = fixture("app/main.ts");
		const node = run(NODE.command!, ["--import", BUN.args[1]!, file]);
		expect(node.errors.join("\n")).toContain("node --import @sohedra/svelte-opentui/node");
		const bun = run(BUN.command!, [
			"--preload",
			path.join(packageFolder, "src/build/node-hooks.ts"),
			file,
		]);
		expect(bun.errors.join("\n")).toContain("bun --preload @sohedra/svelte-opentui/bun");
	});

	it.runIf(BUN.command)("without a loader says that Svelte's server build was loaded", () => {
		const bun = run(BUN.command!, [fixture("app/main.ts")]);
		expect(bun.errors.join("\n")).toContain("--preload @sohedra/svelte-opentui/bun");
		expect(bun.errors.join("\n")).toContain("svelte_server_build");
	});
});
