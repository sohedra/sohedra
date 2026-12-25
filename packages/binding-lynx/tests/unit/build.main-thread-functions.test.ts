import { rspack } from "@rsbuild/core";
import { describe, expect, it } from "@rstest/core";

import mainThreadFunctionsLoader, {
	mainThreadFunctionsModuleSource,
	mainThreadFunctionsSource,
} from "../../src/build/loaders/main-thread-function-loader.ts";

type LoaderContext = ThisParameterType<typeof mainThreadFunctionsLoader>;

/** A thread's copy of the component `source`. */
function edited(source: string, isMainThread = true, file = "src/App.svelte"): string {
	const options = { isMainThread, isReplaceable: false, valueFrom: "value", bodiesFrom: "bodies" };
	const own = new rspack.sources.RawSource(source);
	return mainThreadFunctionsSource(own, file, options).source().toString();
}

/** What the function in `script` captures, as the code that reads it. */
function captured(script: string): string | undefined {
	return /\(\) => \(\{ (.*?) ?\}\)/.exec(edited(`<script>${script}</script>`, false))?.[1];
}

/** What the loader gives for the module `code`: its error, or `null`. */
function loadedModule(code: string): unknown {
	let failed: unknown;
	const loader = {
		resourcePath: "/app/src/move.ts",
		rootContext: "/app",
		getOptions: () => ({
			isMainThread: true,
			isReplaceable: false,
			valueFrom: "value",
			bodiesFrom: "bodies",
		}),
		callback: (error: unknown) => {
			failed = error;
		},
	};
	// Boundary: the loader uses only these of its context.
	mainThreadFunctionsLoader.call(loader as unknown as LoaderContext, code);
	return failed;
}

const ON_BACKGROUND = `import { runOnBackground as bg } from "@sohedra/svelte-lynx";`;

const f = (body: string): string => `const f = (event) => { "main thread"; ${body} };`;

describe("What a main-thread function captures", () => {
	it.each([
		["nothing it declares itself", `let a; ${f("let a = 1; a; event; { const b = a; b; }")}`, ""],
		["nothing global", f("console.log(Math.PI, lynx, undefined);"), ""],
		["nothing it declares with var, below", `let a; ${f("a; if (event) { var a = 1; }")}`, ""],
		[
			"no names that aren't variables",
			`let a, b; ${f("event.a; ({ a: 1 }); b: for (;;) break b;")}`,
			"",
		],
		["a name outside the block that hides it", `let a = 1; ${f("{ let a = 2; } a;")}`, "a: a"],
		["a name that a loop hides only in itself", `let a; ${f("for (const a of []) {} a;")}`, "a: a"],
		["what functions in it read", `let a; ${f("[1].map((n) => n + a);")}`, "a: a"],
		["nothing that a catch names", `let a; ${f("try {} catch (a) { a; }")}`, ""],
		["nothing that a for…in names", `let a; ${f("for (const a in {}) { a; }")}`, ""],
		["a shorthand property", `let a; ${f("({ a });")}`, "a: a"],
		["a default value", `let a; const f = (n = a) => { "main thread"; };`, "a: a"],
		["a member", `let a; ${f("a.b;")}`, "a: a && { b: a.b }"],
		["a member by its text", `let a; ${f('a["x-y"];')}`, 'a: a && { "x-y": a["x-y"] }'],
		["two members", `let a; ${f("a.b.c; a.b.d;")}`, "a: a && { b: a.b && { c: a.b.c, d: a.b.d } }"],
		["all of it beside a member", `let a; ${f("a.b; a;")}`, "a: a"],
		["what a method is called on", `let a; ${f("a.b.c();")}`, "a: a && { b: a.b }"],
		["what a computed member is read of", `let a, i; ${f("a[i];")}`, "a: a, i: i"],
		["what an optional member is read of", `let a; ${f("a?.b;")}`, "a: a"],
		[
			"a ref, or another object's current",
			`let a; ${f("a.current.b;")}`,
			"a: __sohedra_isMainThreadRef(a) ? a : a && { current: a.current && { b: a.current.b } }",
		],
		[
			"nothing that it gives to runOnBackground",
			`${ON_BACKGROUND} let a; ${f("bg(() => a)();")}`,
			"",
		],
		[
			"what it gives to a runOnBackground of its own",
			`${ON_BACKGROUND} let a; ${f("const bg = (b) => b; bg(a);")}`,
			"a: a",
		],
	])("is %s", (_, script, expected) => {
		expect(captured(script)).toBe(expected);
	});

	it("is the same on both threads, under the same id", () => {
		const source = `<script>let a; ${f("a;")}</script><view main-thread:ontap={() => { "main thread"; a; }} />`;
		const ids = (isMainThread: boolean): string[] => {
			return [...edited(source, isMainThread).matchAll(/_mainThreadFunction\((".*?"),/g)].map(
				([, id = ""]) => id,
			);
		};
		expect(ids(true)).toHaveLength(2);
		expect(new Set(ids(true)).size).toBe(2);
		expect(ids(false)).toEqual(ids(true));
	});
});

describe("A component", () => {
	it("stays as it is without the directive", () => {
		const source = `<script>const f = () => { const text = "main thread"; };</script>`;
		expect(edited(source)).toBe(source);
	});

	it("keeps its lines on the background, for Svelte's warnings", () => {
		const source = `<script>\nlet a;\nfunction f() {\n"main thread";\n}\nexport function g() {\n"main thread";\n}\nconst last = 1;\n</script>`;
		const copy = edited(source, false).split("\n");
		expect(copy.findIndex((line) => line.startsWith("const last"))).toBe(8);
	});

	it("has no import of a type that a main-thread function names on the main thread", () => {
		const source = `<script lang="ts">import type { T } from "./t"; import Card from "./Card.svelte"; ${f("const n: T = 1; n;")}</script>`;
		expect(edited(source)).toContain("void (() => Card)");
		expect(edited(source)).not.toContain("void (() => T)");
	});

	it("loses the mark of a shared import, and keeps its other attributes", () => {
		const source = `<script>import a from "./a" with { runtime: "shared", type: "json" }; a;</script>`;
		expect(edited(source)).toContain(`import a from "./a" with { type: "json" }; a;`);
	});
});

/** The id that `code` gives the binding's function `name`. */
const idOf = (code: string, name: string): string | undefined => {
	return new RegExp(`${name}\\(("[^"]+")`).exec(code)?.[1];
};

describe("A module", () => {
	it("has its strings as written in what a function captures", () => {
		const source = `const tags = {}; export const f = () => { "main thread"; tags["</script>"]; };`;
		const options = { isMainThread: false, isReplaceable: false, valueFrom: "v", bodiesFrom: "b" };
		const own = new rspack.sources.RawSource(source);
		const text = mainThreadFunctionsModuleSource(own, "src/tags.ts", options).source().toString();
		expect(text).toContain(`{ tags: tags && { "</script>": tags["</script>"] } }`);
	});
});

describe("What a main-thread function gives to runOnBackground", () => {
	it.each([
		["an expression", `const f = () => { "main thread"; bg(save)(1); bg(() => "here")(); };`],
		["a declaration", `function f() {\n"main thread";\nbg(save)(1);\nbg(() =>\n"here")(); }`],
		["an export", `export function f() { "main thread"; bg(save)(1); bg(() => "here")(); }`],
		[
			"a switch's",
			`switch (1) { case 1: function f() { "main thread"; bg(save)(1); bg(() => "here")(); } }`,
		],
	])("is only in the background's copy, for %s", (_, script) => {
		const source = `<script>${ON_BACKGROUND}\n${script}\nconst last = 1;</script>`;
		const copy = edited(source, false);
		expect(copy).toMatch(/\(\) => \(\s*save\), \(\) => \(\s*\(\) =>\s*"here"\)/);
		expect(copy).not.toContain("main thread");
		expect(copy.split("\n")).toHaveLength(source.split("\n").length);

		const mainThread = edited(source, true);
		expect(mainThread).toContain("bg(__sohedra_background[0])(1);");
		expect(mainThread).toContain("bg(__sohedra_background[1])();");
		expect(mainThread).toContain("() => [() => null,() => null]");
		expect(mainThread).not.toMatch(/save|here/);
	});

	it("can have main-thread functions, which both copies have under one id", () => {
		const source = `<script>${ON_BACKGROUND} ${f(`bg(() => go(() => { "main thread"; 1; }))();`)}</script>`;
		const given = /go\((__sohedra.*)/.exec(edited(source, false))?.[1] ?? "";
		const id = idOf(given, "mainThreadFunction");
		expect(id).toBeDefined();
		expect(idOf(edited(source, true), "defineMainThreadFunction")).toBe(id);
	});
});

describe("A build error", () => {
	it.each([
		["a changed value", `let a;\n${f("a = 1;")}`, "can't change `a`", "a = 1"],
		["a counted value", `let a;\n${f("a++;")}`, "can't change `a`", "a++"],
		["a destructured value", `let a;\n${f("[{ a }] = [];")}`, "can't change `a`", "[{ a }]"],
		["a loop's value", `let a;\n${f("for (a of []) {}")}`, "can't change `a`", "for (a"],
		["this", f("this.x;"), "has no `this`", "this.x"],
		["a generator", `const f = function* () { "main thread"; };`, "generator", "function*"],
		["a method", `const o = { f() { "main thread"; } };`, "method", "() {"],
		["a getter", `const o = { get f() { "main thread"; return 1; } };`, "method", "() {"],
		["a class's method", `class C { f() { "main thread"; } }`, "method", "() {"],
		["a rune", f("$state.snapshot(event);"), "`$state` doesn't work", "$state"],
		[
			"a background function that reads the main thread's",
			`${ON_BACKGROUND}\n${f("const n = 1; bg(() => save(n))();")}`,
			"The background can't read `n`",
			"n))",
		],
		["a store's value", `let count;\n${f("$count;")}`, "`$count` doesn't work", "$count"],
	])("tells of %s, with its place", (_, script, problem, at) => {
		const source = `<script>\n${script}\n</script>`;
		const before = source.slice(0, source.indexOf(at)).split("\n");
		const place = `src/App.svelte:${before.length}:${(before.at(-1)?.length ?? 0) + 1}`;

		expect(() => edited(source)).toThrow(problem);
		expect(() => edited(source)).toThrow(place);
	});

	it("tells of an element of bind:this, and leaves another variable of its name", () => {
		const bound = `<view bind:this={box} />`;
		const source = `<script>let box; ${f("box.id;")}</script>${bound}`;
		expect(() => edited(source)).toThrow("use a mainThreadRef() with main-thread:ref");

		const item = `{#each [1] as box}<view main-thread:ontap={() => { "main thread"; box.id; }} />{/each}`;
		expect(() => edited(`<script>let box;</script>${bound}${item}`)).not.toThrow();
	});

	it.each([
		["on the first line", `export const f = function* () { "main thread"; };`, "move.ts:1:18"],
		["below it", `let a;\n\tconst f = () => { "main thread"; a = 1; };`, "move.ts:2:35"],
		["of the parser", `"main thread";\nconst = 1;`, "move.ts:2:7"],
	])("has its place in a module: %s", (_, code, place) => {
		expect(String(loadedModule(code))).toContain(`src/${place}`);
	});

	it("isn't told of in a module that only names the directive", () => {
		expect(loadedModule(`export const directive = ["main thread"];`)).toBeNull();
	});

	it("leaves `this` to the functions that have one", () => {
		expect(() => edited(`<script>${f("({ x() { return this; } });")}</script>`)).not.toThrow();
	});
});
