// Checked by `pnpm check`, not run. What each element takes, through the call the Svelte language
// tools make of a component's markup (`svelteOpenTUI.createElement`): OpenTUI's options, the
// binding's events and attachments, and nothing else.

import type { SyntaxStyle } from "@opentui/core";
import type { OpenTUIElement } from "@sohedra/binding-opentui/elements";

const element = svelteOpenTUI.createElement;

element("box", { flexDirection: "row", padding: 1, border: true, focused: true });
element("box", { onMouseDown: (event) => void event.x, onKeyDown: (key) => void key.name });
element("scrollbox", { scrollY: true });
element("text", { content: "a", fg: "#fff", attributes: 1 });
element("input", {
	value: "typed",
	placeholder: "Name",
	onInput: (value) => void value.length,
	onSubmit: (value) => void value.length,
});
element("textarea", {
	initialValue: "a",
	onSubmit: (event) => void event,
	onContentChange: () => {},
});
element("select", {
	options: [{ name: "a", description: "" }],
	onChange: (index, option) => void [index + 1, option?.name],
});
element("tab-select", { options: [], onSelect: (index) => void (index + 1) });
element("ascii-font", { text: "Hi" });
declare const syntaxStyle: SyntaxStyle;
element("code", { content: "let a = 1", syntaxStyle });
element("markdown", { content: "# Title", syntaxStyle });
// @ts-expect-error OpenTUI needs a syntax style to color code.
element("code", { content: "let a = 1" });
element("span", { fg: "red" });
element("b", {});
element("a", { href: "https://example.com" });
element("br", {});
element("svelte:options", { runes: true });
element("svelte:boundary", { onerror: (error) => void error });
element("box", {
	[Symbol("@attach")]: (node: OpenTUIElement<"box">) => {
		node.focus();
		void node.renderable?.flexDirection;
	},
});

// A tag only known at run time takes any attribute.
declare const tag: string;
element(tag, { anything: 1 });
// @ts-expect-error `<div>` is not an OpenTUI element.
element("div", {});
// @ts-expect-error a misspelled tag is no element either.
element("bxo", {});
// @ts-expect-error a box has no `value`.
element("box", { value: "a" });
// @ts-expect-error an input's onInput gets the value, a string.
element("input", { onInput: (value: number) => void value });
// @ts-expect-error an inline element has no layout.
element("span", { width: 4 });
// @ts-expect-error `style` is not an OpenTUI option.
element("box", { style: "color: red" });
