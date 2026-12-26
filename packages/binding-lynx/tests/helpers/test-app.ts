import { execFile, spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { BundlePage } from "./bundle.ts";
import type { LazySections, PageSetup, Scripts } from "./bundle.ts";

export const NAME = "@sohedra/svelte-lynx";
export const PACKAGE: string = path.resolve(import.meta.dirname, "../..");
const PROGRAM = "tests/helpers/build-app.ts";

export type Mode = "production" | "development";

/** What `build-app.ts` reads from the environment. */
type BuildSettings = Partial<
	Record<
		"ASSET_PREFIX" | "BUILD_CACHE" | "ENVIRONMENT" | "INLINE_HELPERS" | "OWN_LYNX" | "SOURCE_MAP",
		string
	>
>;

/** An app that counts taps on its `.counter`. */
export const COUNTER = {
	"src/main.ts": `
		import { mountPage } from "${NAME}";
		import Counter from "./Counter.svelte";
		mountPage(Counter, { props: { label: "Count" } });
	`,
	"src/Counter.svelte": `
		<script lang="ts">
			const { label }: { label: string } = $props();
			let count = $state(0);
			const size = () => "32px";
		</script>
		<view class="counter" style="padding: 120px 24px" flatten ontap={() => count++}>
			<text style="color: green; /* a.b */" style:font-size={size()}>{label}: {count}</text>
		</view>
	`,
};

/** An app in a folder of its own, which has the binding and Svelte installed. */
export class TestApp {
	readonly dir: string = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "sohedra-app-")));
	readonly output: string = path.join(this.dir, "dist");

	constructor(files: Readonly<Record<string, string>>) {
		for (const [file, content] of Object.entries(files)) {
			this.write(file, content);
		}
		link(PACKAGE, path.join(this.dir, "node_modules", NAME));
		link(path.join(PACKAGE, "node_modules/svelte"), path.join(this.dir, "node_modules/svelte"));
	}

	write(file: string, content: string): void {
		const to = path.join(this.dir, file);
		fs.mkdirSync(path.dirname(to), { recursive: true });
		fs.writeFileSync(to, content);
	}

	/** Builds it, and gives what the build printed. */
	async build(mode: Mode = "production", settings: BuildSettings = {}): Promise<string> {
		const { stdout, stderr } = await promisify(execFile)(
			process.execPath,
			[PROGRAM, mode, this.output, this.dir],
			{ cwd: PACKAGE, env: { ...process.env, ...settings, NODE_ENV: mode } },
		);
		return stdout + stderr;
	}

	/** Serves it in development, until the process is killed. */
	serve(port: string): ChildProcess {
		return spawn(process.execPath, [PROGRAM, "development", this.output, this.dir, port], {
			cwd: PACKAGE,
			env: { ...process.env, NODE_ENV: "development" },
			stdio: "ignore",
		});
	}

	/** What Lynx's encoder got of the page, as JSON. */
	get encoded(): string {
		return fs.readFileSync(`${this.output}.json`, "utf8");
	}

	/** The page's two scripts. */
	get scripts(): Scripts {
		// Boundary: `build-app.ts` wrote the encoder's options there.
		const { lepusCode, manifest } = JSON.parse(this.encoded) as {
			readonly lepusCode: { readonly root: string };
			readonly manifest: Readonly<Record<string, string>>;
		};
		return {
			mainThread: lepusCode.root,
			background: manifest["/.lynx/main/background.js"] ?? "",
		};
	}

	/** Its lazy bundles, each by its address under `folder`. */
	lazyBundles(folder: string): ReadonlyMap<string, LazySections> {
		const from = `${this.output}.lazy`;
		const files = fs.existsSync(from) ? fs.readdirSync(from) : [];
		return new Map(
			files.map((file) => {
				// Boundary: `build-app.ts` wrote the encoder's options there.
				const { customSections } = JSON.parse(fs.readFileSync(path.join(from, file), "utf8")) as {
					readonly customSections: LazySections;
				};
				return [folder + file.replace(/\.json$/, ""), customSections];
			}),
		);
	}

	openPage(setup: PageSetup = {}): BundlePage {
		const page = new BundlePage(setup);
		page.run(this.scripts);
		return page;
	}

	remove(): void {
		fs.rmSync(this.dir, { recursive: true, force: true });
	}
}

/** Gives the folder `to` what `from` is, as a package manager does. */
function link(from: string, to: string): void {
	fs.mkdirSync(path.dirname(to), { recursive: true });
	fs.symlinkSync(fs.realpathSync(from), to);
}
