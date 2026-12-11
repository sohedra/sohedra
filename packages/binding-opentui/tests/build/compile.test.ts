// The compile step: the mistakes it can see in a component's markup are errors with their place,
// and a bare attribute reaches the renderer as `true`.

import { describe, expect, it } from "vitest";

import { compileComponent } from "../../src/build/compile.ts";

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
		expect(failure("<code>label</code>").code).toBe("text_where_none");
		expect(failure("<select>{'label'}</select>").code).toBe("text_where_none");
		expect(failure("<textarea><b>bold</b></textarea>").code).toBe("text_where_none");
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
});
