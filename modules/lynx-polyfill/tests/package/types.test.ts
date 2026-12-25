// The types an app gets for what it imports: each import declares the globals it installs on
// either thread, and nothing else, so `URL` type-checks after `import "@sohedra/lynx-polyfill/url"`
// and is a type error without it. An app's own file is checked as Sohedra's base tsconfig has it:
// the language through ES2025 and no DOM; and with the DOM or Node's types beside the package's,
// whose declarations of the same globals the base's `skipLibCheck` leaves alone.

import path from "node:path";

import { afterAll, describe, expect, it } from "@rstest/core";
import { createFileSystemLayer } from "typescript/fs";
import { API, flattenDiagnosticMessage, SymbolFlags } from "typescript/sync";
import type { Project } from "typescript/sync";

import { installedGlobals } from "../../scripts/types/generate.ts";
import { PACKAGE_NAME, subpaths } from "./entry-script.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
// In the package, which resolves its own name through its `exports`.
const APP_FILE = path.join(ROOT, "tests/package/app-under-test.ts");

/** Sohedra's base tsconfig, as far as the globals go. */
const BASE = {
	noEmit: true,
	strict: true,
	target: "ES2025",
	lib: ["ES2025"],
	types: [] as readonly string[],
	module: "ESNext",
	moduleResolution: "bundler",
	skipLibCheck: false,
};

const api = new API({ cwd: ROOT });
afterAll(() => api.close());

/** A project of the app file holding `code`, with `options` over the base's. */
function project(code: string, options: Partial<typeof BASE> = {}): Project {
	const compilerOptions = { ...BASE, ...options };
	const config = path.join(path.dirname(APP_FILE), "tsconfig.app-under-test.json");
	const snapshot = api.createSnapshot({
		openProjects: [config],
		fileSystem: createFileSystemLayer([
			[config, JSON.stringify({ compilerOptions, files: [APP_FILE] })],
			[APP_FILE, code],
		]),
	});
	const opened = snapshot.getConfiguredProject(config);
	if (opened === undefined) throw new Error("TypeScript opened no project of the app.");
	return opened;
}

/** What the check reports, as `TS1234 message` lines. */
function diagnostics({ program }: Project): string[] {
	return [
		...program.getConfigFileParsingDiagnostics(),
		...program.getProgramDiagnostics(),
		...program.getSyntacticDiagnostics(),
		...program.getGlobalDiagnostics(),
		...program.getSemanticDiagnostics(),
	].map((diagnostic) => `TS${diagnostic.code} ${flattenDiagnosticMessage(diagnostic, " ")}`);
}

/** The globals an app file sees as values, of `names`. */
function valuesSeen({ checker }: Project, names: readonly string[]): string[] {
	return names.filter((name) => checker.resolveName(name, SymbolFlags.Value) !== undefined);
}

const installed = installedGlobals();
const everyGlobal = [...new Set([...installed.values()].flat())].sort();

/** What an app writes with the baseline's globals. */
const APP = `
import "${PACKAGE_NAME}";
const url = new URL("/inbox?unread=1", "https://example.com");
const unread: string | null = url.searchParams.get("unread");
for (const [name, value] of url.searchParams) void [name, value];
const controller = new AbortController();
const signal: AbortSignal = AbortSignal.any([controller.signal, AbortSignal.timeout(1000)]);
const response: Promise<unknown> = fetch(url, { signal }).then((answer) => answer.json());
const bytes: Uint8Array = new TextEncoder().encode("é");
const text: string = new TextDecoder().decode(bytes);
const copy: { at: Date } = structuredClone({ at: new Date() });
const elapsed: number = performance.now();
const encoded: string = btoa("hi");
self.addEventListener("error", (event) => void event);
const agent: string = navigator.userAgent;
queueMicrotask(() => {});
reportError(new Error("x"));
const body = new Response("x").body;
if (body) for await (const chunk of body) void chunk;
export { unread, response, text, copy, elapsed, encoded, agent };
`;

describe("the types of each import", () => {
	it.each(subpaths())(
		`import "${PACKAGE_NAME}%s" declares the globals it installs, and no other`,
		(subpath) => {
			const checked = project(`import "${PACKAGE_NAME}${subpath}";\nexport {};\n`);
			expect(diagnostics(checked)).toEqual([]);
			// The language's own globals (`Iterator`) are ES2025's, which the base's lib declares.
			const own = (installed.get(subpath) ?? []).filter((name) => name !== "Iterator");
			expect(valuesSeen(checked, everyGlobal)).toEqual(own);
		},
	);

	it("leave every global the package fills a type error without an import", () => {
		const checked = project("export {};\n");
		expect(valuesSeen(checked, everyGlobal)).toEqual([]);
		expect(
			diagnostics(project("export const address = new URL('https://example.com');\n")),
		).toEqual(["TS2304 Cannot find name 'URL'."]);
	});

	it("check what an app writes with the baseline, with every declaration file checked", () => {
		expect(diagnostics(project(APP))).toEqual([]);
	});

	it("check the same beside the DOM's and Node's types, as the base's skipLibCheck has it", () => {
		expect(diagnostics(project(APP, { lib: ["ES2025", "DOM"], skipLibCheck: true }))).toEqual([]);
		expect(diagnostics(project(APP, { types: ["node"], skipLibCheck: true }))).toEqual([]);
	});
});
