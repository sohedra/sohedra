// Runs components on Bun: `bun --preload @sohedra/svelte-opentui/bun --conditions=svelte-custom-renderer
// --conditions=development app.ts`, or the same in bunfig.toml. The first condition gives Svelte's
// client runtime instead of its server one, the second its messages in full (leave it out in
// production); the plugin loads `.svelte`, `.svelte.js` and `.svelte.ts` files compiled.

import { readFileSync } from "node:fs";

import { compileComponent, compileRuneModule } from "./compile.ts";
import { withInlineMap } from "./source-text.ts";

/** What this plugin uses of Bun's global, which Node's types don't declare. */
interface BunRuntime {
	plugin(plugin: {
		name: string;
		setup(build: {
			onLoad(
				options: { filter: RegExp },
				load: (args: { path: string }) => { contents: string; loader: "js" },
			): void;
		}): void;
	}): void;
	Transpiler: new (options: { loader: "ts" }) => { transformSync(code: string): string };
}

// Boundary: this module runs only on Bun, whose global `Bun` has these members.
const bun = (globalThis as unknown as { Bun: BunRuntime }).Bun;
const typescript = new bun.Transpiler({ loader: "ts" });

bun.plugin({
	name: "@sohedra/svelte-opentui",
	setup(build) {
		build.onLoad({ filter: /\.svelte(\.js|\.ts)?$/ }, ({ path }) => {
			const source = readFileSync(path, "utf8");
			const options = { filename: path, development: process.env["NODE_ENV"] !== "production" };
			const compiled = path.endsWith(".svelte")
				? compileComponent(source, options)
				: compileRuneModule(
						path.endsWith(".ts") ? typescript.transformSync(source) : source,
						options,
					);
			return { contents: withInlineMap(compiled), loader: "js" };
		});
	},
});
