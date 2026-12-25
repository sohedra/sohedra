import { SourceMap } from "node:module";

import { describe, expect, it } from "vitest";

import { compileComponent, compileFile } from "../../src/build/compile.ts";
import type { Compiled } from "../../src/build/compile.ts";
import { applyEdits } from "../../src/build/edits.ts";

const compiled = (markup: string): string =>
	compileComponent(markup, { filename: "/app/App.svelte" }).code;

/** The error compiling `markup` throws, with its code and the place it names. */
function failure(markup: string): { code: unknown; where: string | undefined } {
	try {
		compiled(markup);
	} catch (error) {
		const { code, message } = error as Error & { code?: unknown };
		return { code, where: /at (\S+)/.exec(message)?.[1] };
	}
	throw new Error("It compiled.");
}

describe("a component's markup", () => {
	it("with a tag OpenTUI has no element for, fails with its place", () => {
		expect(failure("<box>\n\t<view></view>\n</box>")).toEqual({
			code: "unknown_element",
			where: "/app/App.svelte:2:2",
		});
	});

	it("with a block element inside a text, fails", () => {
		expect(failure("<text>a <box></box></text>").code).toBe("block_in_text");
		expect(failure("<text>{#if true}<box></box>{/if}</text>").code).toBe("block_in_text");
	});

	it("with text, a value or an inline element where no text goes, fails", () => {
		expect(failure("<code>label</code>").code).toBe("nothing_inside");
		expect(failure("<select>{'label'}</select>").code).toBe("nothing_inside");
		expect(failure("<textarea><b>bold</b></textarea>").code).toBe("nothing_inside");
	});

	it("with a <line-number> around no lines, fails and says what goes there", () => {
		for (const markup of ["<line-number><b>a</b></line-number>", "<line-number>a</line-number>"]) {
			expect(() => compiled(markup)).toThrow("Put it in a <code>, a <text> or a <textarea>");
		}
	});

	it("leaves text that a component or a snippet places to where it goes", () => {
		expect(() =>
			compiled(
				"<script>import Child from './Child.svelte';</script><select><Child>a</Child></select>",
			),
		).not.toThrow();
		expect(() => compiled("<select>{#snippet label()}a{/snippet}</select>")).not.toThrow();
	});

	it("with CSS of any kind, fails", () => {
		expect(failure("<box></box><style>box { color: red }</style>")).toEqual({
			code: "no_css",
			where: "/app/App.svelte:1:12",
		});
		expect(failure('<box class="card"></box>').code).toBe("no_css");
		expect(failure('<box style="color: red"></box>').code).toBe("no_css");
		expect(failure("<box class:on={true}></box>").code).toBe("no_css");
		expect(failure("<box style:color={'red'}></box>").code).toBe("no_css");
	});

	it("with a custom property on a component, fails", () => {
		const source = "<script>import Child from './Child.svelte';</script><Child --color=\"red\" />";
		expect(failure(source).code).toBe("no_css");
	});

	it("with an unknown tag that has a hyphen, leaves it to extend()", () => {
		expect(() => compileComponent("<qr-code>x</qr-code>", { filename: "A.svelte" })).not.toThrow();
	});

	it("with an event the element does not have, or spelled in lower case, fails", () => {
		expect(failure("<box onmousedown={() => {}}></box>").code).toBe("unknown_event");
		expect(failure("<box onContentChange={() => {}}></box>").code).toBe("unknown_event");
		expect(() => compiled("<textarea onContentChange={() => {}}></textarea>")).not.toThrow();
	});

	it("gives a bare attribute as true, and a written empty one as written", () => {
		const code = compiled('<box focused></box><text content=""></text>');
		expect(code).toContain("'focused', true");
		expect(code).toContain("content: ''");
	});

	it("with a callback whose answer counts and no function, fails with its place", () => {
		expect(failure("<code {...rest} onHighlight />")).toEqual({
			code: "attribute_invalid_event_handler",
			where: "/app/App.svelte:1:17",
		});
	});

	it("is checked in every branch of a block", () => {
		for (const markup of [
			"{#if a}a{:else}<view />{/if}",
			"{#each a as b}a{:else}<view />{/each}",
			"{#await a}<view />{:then b}a{/await}",
			"{#await a}a{:then b}<view />{/await}",
			"{#await a}a{:catch b}<view />{/await}",
			"{#key a}<view />{/key}",
			"<svelte:boundary><view /></svelte:boundary>",
		]) {
			expect(failure(markup).code, `in ${markup}`).toBe("unknown_element");
		}
	});

	it('with another whiteSpace than "pre", fails with its place', () => {
		for (const value of ["whiteSpace", 'whiteSpace="pre-line"', 'whiteSpace={"pre"}']) {
			expect(failure(`<text ${value}>a</text>`), `with ${value}`).toEqual({
				code: "white_space",
				where: "/app/App.svelte:1:7",
			});
		}
	});

	it("inside a slot is checked as any other", () => {
		expect(failure("<box><slot><view /></slot></box>").code).toBe("unknown_element");
		expect(failure("<text><slot><box /></slot></text>").code).toBe("block_in_text");
	});

	it('gives a component in whiteSpace="pre" no children that its author did not write', () => {
		const inPre = (content: string): string =>
			compiled(
				`<script>import Child from "./Child.svelte";</script><box whiteSpace="pre"><Child>${content}</Child></box>`,
			);
		expect(inPre("\n\t{#snippet title()}x{/snippet}\n")).not.toContain("children");
		expect(inPre("\n{#snippet children()}x{/snippet}\n")).toContain("children");
		expect(inPre("{#snippet title()}x{/snippet}\na\n")).toContain("'\\na\\n'");
	});
});

/** Where `text` of the compiled code is in the file as written: `line:column`, 1-based. */
function placeInSource({ code, map }: Compiled, text: string): string {
	const before = code.slice(0, code.indexOf(text)).split("\n");
	const entry = new SourceMap({ ...map, sourceRoot: "" }).findEntry(
		before.length - 1,
		before.at(-1)!.length,
	);
	if (!("originalLine" in entry)) throw new Error(`${text} has no place in the source.`);
	return `${entry.originalLine + 1}:${entry.originalColumn + 1}`;
}

// The white space of the text is joined before Svelte compiles it, which moves every later line.
const LINES_BEFORE = "<text>\n\tone\n\ttwo\n\tthree\n</text>\n";
/** What Svelte warns of. */
const PROP_READ_ONCE = "<script>let { size } = $props(); const once = size;</script>";

describe("a component after a text of many lines", () => {
	it("maps to its lines as written", () => {
		const source = `${LINES_BEFORE}<box title={findMe} focused></box>`;
		expect(placeInSource(compileComponent(source, { filename: "A.svelte" }), "findMe")).toBe(
			"6:13",
		);
	});

	it("has the file as written in its map", () => {
		const source = `${LINES_BEFORE}<box focused></box>`;
		expect(compileComponent(source, { filename: "A.svelte" }).map.sourcesContent).toEqual([source]);
		const runeModule = "export const a: number = $state(1);";
		expect(compileFile(runeModule, { filename: "a.svelte.ts" }).map.sourcesContent).toEqual([
			runeModule,
		]);
	});

	it("has Svelte's errors with their place and lines", () => {
		const source = `${LINES_BEFORE}<box title={$state(1)}></box>`;
		expect(() => compiled(source)).toThrowErrorMatchingInlineSnapshot(`
			[CompileError: \`$state(...)\` can only be used as a variable declaration initializer, a class field declaration, or the first assignment to a class field at the top level of the constructor.
			  at /app/App.svelte:6:13
			4 | 	three
			5 | </text>
			6 | <box title={$state(1)}></box>
			  |             ^
			https://svelte.dev/e/state_invalid_placement]
		`);
	});

	it("has Svelte's warnings with their place and lines", () => {
		const source = `${LINES_BEFORE}${PROP_READ_ONCE}`;
		const { warnings } = compileComponent(source, { filename: "/app/App.svelte" });
		expect(warnings).toMatchInlineSnapshot(`
			[
			  "This reference only captures the initial value of \`size\`. Did you mean to reference it inside a \`$derived(...)\` instead?
			  at /app/App.svelte:6:47
			4 | 	three
			5 | </text>
			6 | <script>let { size } = $props(); const once = size;</script>
			  |                                               ^
			https://svelte.dev/e/state_referenced_locally",
			]
		`);
	});
});

describe("a file that starts with a byte order mark", () => {
	it("compiles, and has the places of its mistakes", () => {
		const component = (source: string): string =>
			compileFile(`\uFEFF${source}`, { filename: "/app/App.svelte" }).code;
		expect(component('<box focusable title="ab">\n\t<text>\n\t\ta\n\t</text>\n</box>')).toContain(
			"'focusable', true",
		);
		expect(() => component("<box>\n<view /></box>")).toThrow("/app/App.svelte:2:1\n");
		const filename = "/app/a.svelte.ts";
		expect(() => compileFile("\uFEFFlet a = 1;\na = $state(1);", { filename })).toThrow(
			"/app/a.svelte.ts:2:5\n",
		);
	});
});

describe("a rune module with a mistake in its TypeScript", () => {
	it("fails with its file and line", () => {
		const source = "// A comment.\nexport let a = $state<number>(;";
		expect(() => compileFile(source, { filename: "/app/bad.svelte.ts" }))
			.toThrowErrorMatchingInlineSnapshot(`
				[SyntaxError: Expression expected
				  at /app/bad.svelte.ts:2
				// A comment.
				export let a = $state<number>(;
				                              ^]
			`);
	});
});

it("a component with an edit in every line takes time in step with its length", () => {
	const line = "<box focusable></box>\n";
	const source = line.repeat(40_000);
	const edits = Array.from({ length: 40_000 }, (_, index) => {
		const end = index * line.length + "<box focusable".length;
		return { start: end, end, text: "={true}" };
	});
	const startedAt = performance.now();
	applyEdits(source, edits, "A.svelte");
	// It takes 50 ms; with a search from the first line for each edit, half a minute.
	expect(performance.now() - startedAt).toBeLessThan(5000);
});

describe("a package's component", () => {
	const filename = "/app/node_modules/badge/Badge.svelte";

	it("compiles in Svelte 4's syntax", () => {
		const legacy = "<script>export let label;</script><text>{label}</text>";
		expect(() => compiled(legacy)).toThrow("Cannot use `export let` in runes mode");
		expect(compileComponent(legacy, { filename }).code).toContain("flags/legacy");
	});

	it("compiles without its CSS", () => {
		const styled =
			'<box class="card" class:on={true} style="a: b" style:color="red"></box><style>.card { color: red }</style>';
		const { code } = compileComponent(styled, { filename });
		expect(code).not.toMatch(/card|class|style|red/);
	});

	it("has the content of its slots and fragments as its other content", () => {
		const content = "<box focusable class='x'></box><text>a\n\tb</text>";
		for (const markup of [
			`<slot>${content}</slot>`,
			`<script>import Child from "./Child.svelte";</script><Child><svelte:fragment slot="a">${content}</svelte:fragment></Child>`,
		]) {
			const { code } = compileComponent(markup, { filename });
			expect(code).toContain("'focusable', true");
			expect(code).toContain("'a b'");
			expect(code).not.toContain("class");
		}
	});

	it("keeps the options it was written with", () => {
		const source = "<svelte:options runes={false} preserveWhitespace /><text>a</text>";
		expect(() => compileComponent(source, { filename })).not.toThrow();
	});

	it("has no warnings: the app can't change it", () => {
		expect(compileComponent(PROP_READ_ONCE, { filename }).warnings).toEqual([]);
	});
});

describe("compiler options", () => {
	it("for development name the file in a component and in a rune module", () => {
		const component = (development: boolean): string =>
			compileFile("<text>a</text>", { filename: "/app/App.svelte", development }).code;
		expect(component(true)).toContain("App[$.FILENAME] = '/app/App.svelte'");
		expect(component(false)).not.toContain("FILENAME");
		const runeModule = (development: boolean): string =>
			compileFile("let a = $state(1); a = 2;", { filename: "a.svelte.ts", development }).code;
		expect(runeModule(true)).toContain("$.tag(");
		expect(runeModule(false)).not.toContain("$.tag(");
	});

	it("filter the warnings of a rune module", () => {
		const source = "let a = $state(1); export const b = a; export const add = () => a++;";
		const warnings = (compilerOptions: object): string[] =>
			compileFile(source, { filename: "a.svelte.ts", compilerOptions }).warnings;
		expect(warnings({})).toHaveLength(1);
		expect(warnings({ warningFilter: () => false })).toEqual([]);
	});

	it("of the app reach components and rune modules", () => {
		const compilerOptions = { experimental: { async: true } };
		const component = "<text>{await 1}</text>";
		const ofPackage = { filename: "/app/node_modules/a/A.svelte" };
		const runeModule = "const value: number = $derived(await 1); export const read = () => value;";
		expect(() => compiled(component)).toThrow("experimental.async");
		expect(() => compileFile(component, { filename: "A.svelte", compilerOptions })).not.toThrow();
		expect(() => compileFile(component, ofPackage)).toThrow("experimental.async");
		expect(() => compileFile(component, { ...ofPackage, compilerOptions })).not.toThrow();
		expect(() => compileFile(runeModule, { filename: "a.svelte.ts" })).toThrow("await");
		expect(() =>
			compileFile(runeModule, { filename: "a.svelte.ts", compilerOptions }),
		).not.toThrow();
	});

	it("that can't work in the terminal are refused, written as a function too", () => {
		const refused = (compilerOptions: object): void => {
			compileComponent("<box />", { filename: "A.svelte", compilerOptions });
		};
		const message = expect.objectContaining({ code: "compiler_option" });
		expect(() => refused({ css: "injected" })).toThrow(message);
		expect(() => refused({ generate: "server" })).toThrow(message);
		expect(() => refused({ runes: false })).toThrow(message);
		expect(() => refused({ runes: () => false })).toThrow(message);
		expect(() => refused({ compatibility: { componentApi: 4 } })).toThrow(message);
		expect(() => refused({ experimental: { customRenderer: true } })).toThrow(message);
		expect(() => refused({ preserveWhitespace: true })).toThrow('whiteSpace="pre"');
		expect(() =>
			refused({
				css: "external",
				// What NODE_ENV decides, as with Svelte's plugin for Vite.
				dev: true,
				runes: () => undefined,
				experimental: { customRenderer: "@sohedra/svelte-opentui/internal/renderer" },
			}),
		).not.toThrow();
	});

	it("of <svelte:options> that work only half are refused", () => {
		expect(failure("<svelte:options preserveWhitespace /><box />")).toEqual({
			code: "preserve_whitespace",
			where: "/app/App.svelte:1:17",
		});
		expect(failure("<svelte:options runes={false} /><box />")).toEqual({
			code: "legacy_component",
			where: "/app/App.svelte:1:17",
		});
		const same = "<svelte:options runes={true} preserveWhitespace={false} /><box />";
		expect(() => compiled(same)).not.toThrow();
	});

	it("of <svelte:options> that make a component for a page are refused", () => {
		expect(failure("<svelte:options customRenderer={null} /><box />").code).toBe("dom_component");
		expect(failure('<svelte:options customElement="my-box" /><box />')).toEqual({
			code: "dom_component",
			where: "/app/App.svelte:1:17",
		});
	});
});
