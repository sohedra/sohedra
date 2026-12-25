import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

import { appFolder } from "../helpers/app-folder.ts";
import { BUN, NODE, packageFolder, run } from "../helpers/processes.ts";

interface Manifest {
	files: string[];
	publishConfig: { exports: Record<string, string | { types?: string; default?: string }> };
}

const app = appFolder(
	{
		"package.json": JSON.stringify({
			type: "module",
			dependencies: { "@sohedra/svelte-opentui": "*", svelte: "*" },
		}),
		"main.ts": `
			import { testRender } from "@sohedra/svelte-opentui/testing";
			import App from "./App.svelte";

			const app = await testRender(App, { renderer: { width: 20, height: 3 } });
			await app.renderOnce();
			console.log(app.captureCharFrame().trim());
			await app.dispose();
			process.exit();
		`,
		"App.svelte": `
			<script>
				import { useTerminal } from "@sohedra/svelte-opentui";
				const terminal = useTerminal();
			</script>
			<text>{terminal.width} wide</text>
		`,
		"dev.ts": `
			import { opentui } from "@sohedra/svelte-opentui/vite";
			import { createServer, createServerModuleRunner } from "vite";

			const server = await createServer({
				logLevel: "error",
				plugins: [opentui()],
				server: { middlewareMode: true, ws: false },
			});
			await createServerModuleRunner(server.environments.ssr).import("/main.ts");
		`,
	},
	{ withoutBinding: true },
);

/** The package as npm would install it: built, with the files and the exports it is published with. */
const installed = path.join(app, "node_modules/@sohedra/svelte-opentui");
const manifest = JSON.parse(
	readFileSync(path.join(packageFolder, "package.json"), "utf8"),
) as Manifest;
execFileSync(process.execPath, [
	path.join(packageFolder, "node_modules/typescript/bin/tsc"),
	"--project",
	path.join(packageFolder, "tsconfig.build.json"),
	"--outDir",
	path.join(installed, "lib"),
]);
for (const file of manifest.files.filter((name) => name !== "lib")) {
	cpSync(path.join(packageFolder, file), path.join(installed, file), { recursive: true });
}
writeFileSync(
	path.join(installed, "package.json"),
	JSON.stringify({ ...manifest, ...manifest.publishConfig }),
);

it("has every file its exports name", () => {
	const named = Object.values(manifest.publishConfig.exports).flatMap((target) =>
		typeof target === "string" ? [target] : Object.values(target),
	);
	expect(named.filter((file) => !existsSync(path.join(installed, file)))).toEqual([]);
});

const loader = (name: string): string[] => [
	"--disable-warning=ExperimentalWarning",
	"--import",
	name,
];
it.each([
	{
		host: NODE,
		args: ["--experimental-ffi", ...loader("@sohedra/svelte-opentui/node"), "main.ts"],
	},
	{ host: BUN, args: ["--preload", "@sohedra/svelte-opentui/bun", "main.ts"] },
	{ host: { ...NODE, name: "Vite's dev server" }, args: [...NODE.args.slice(0, 2), "dev.ts"] },
])(
	"starts an app on $host.name",
	({ host: { command }, args }) => {
		if (command === null) return;
		expect(run(command, args, { cwd: app })).toEqual({
			status: 0,
			stdout: "20 wide\n",
			errors: [],
		});
	},
	30_000,
);
