import { describe, expect, it } from "vitest";

import { appFolder } from "../helpers/app-folder.ts";
import { BUN, NODE, run } from "../helpers/processes.ts";

const DEV = `
	import { opentui } from "@sohedra/svelte-opentui/vite";
	import { createServer, createServerModuleRunner } from "vite";

	const server = await createServer({
		logLevel: "error",
		plugins: [opentui()],
		server: { middlewareMode: true, ws: false },
	});
	await createServerModuleRunner(server.environments.ssr).import("/main.ts");
	await server.close();
`;

/** The files of a package made with Svelte, found by the condition of that name only. */
function sveltePackage(folder: string, value: string, more: object = {}): Record<string, string> {
	const name = folder.slice(folder.lastIndexOf("/") + 1);
	return {
		[`${folder}/package.json`]: JSON.stringify({
			name,
			type: "module",
			exports: { svelte: "./index.svelte.js", default: "./browser.js" },
			peerDependencies: { svelte: "*" },
			...more,
		}),
		[`${folder}/index.svelte.js`]: value,
		[`${folder}/browser.js`]: 'throw new Error("compiled for a browser");',
	};
}

const app = appFolder({
	"package.json": JSON.stringify({
		type: "module",
		dependencies: { "@sohedra/svelte-opentui": "*", chart: "*", icons: "*", plain: "*", old: "*" },
	}),
	"dev.ts": DEV,
	"main.ts": `
		import { icons as inChart } from "chart";
		import { icons } from "icons";
		import { field } from "old/svelte.js";
		import { hidden } from "plain";

		console.log(icons, inChart, hidden, field);
	`,
	...sveltePackage("node_modules/icons", 'export const icons = "icons 1";'),
	...sveltePackage("node_modules/chart", 'export { icons } from "icons";', {
		dependencies: { icons: "2" },
	}),
	...sveltePackage("node_modules/chart/node_modules/icons", 'export const icons = "icons 2";'),
	"node_modules/plain/package.json": JSON.stringify({
		name: "plain",
		type: "module",
		exports: "./index.js",
		dependencies: { hidden: "*" },
	}),
	"node_modules/plain/index.js": 'export { hidden } from "hidden";',
	...sveltePackage("node_modules/hidden", 'export const hidden = $state("hidden");'),
	"node_modules/old/package.json": JSON.stringify({
		name: "old",
		type: "module",
		svelte: "./svelte.js",
	}),
	"node_modules/old/svelte.js": 'export const field = "field";',
});

const FIELD = 'old names its Svelte files only in the "svelte" field of its package.json';

describe("an app whose packages hold Svelte files, some behind another package", () => {
	it.each([
		{ host: "Node.js", command: NODE.command, args: [...NODE.args, "main.ts"] },
		{
			host: "Vite's dev server",
			command: NODE.command,
			args: [...NODE.args.slice(0, 2), "dev.ts"],
		},
	])(
		"gets each in its own version on $host",
		({ command, args }) => {
			const { stdout, errors } = run(command!, args, { cwd: app });
			expect(stdout).toBe("icons 1 icons 2 hidden field\n");
			expect(errors.filter((line) => line.includes("svelte"))).toEqual([
				expect.stringContaining(FIELD),
				expect.stringContaining("Import old/svelte.js instead"),
			]);
		},
		30_000,
	);

	it.runIf(BUN.command)(
		"gets the version the app asks for on Bun, which has one for all",
		() => {
			const { stdout, errors } = run(BUN.command!, [...BUN.args, "main.ts"], { cwd: app });
			expect(stdout).toBe("icons 1 icons 1 hidden field\n");
			expect(errors.join("\n")).toContain(FIELD);
			expect(errors.filter((line) => line.includes("two versions"))).toEqual([
				expect.stringMatching(
					/two versions of icons.+node_modules\/icons, not .+chart\/node_modules/,
				),
			]);
			const production = run(BUN.command!, [...BUN.args, "main.ts"], {
				cwd: app,
				env: { NODE_ENV: "production" },
			});
			expect(production.errors).toEqual([]);
		},
		30_000,
	);
});
