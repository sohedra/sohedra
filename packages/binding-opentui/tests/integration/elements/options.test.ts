import { TextAttributes } from "@opentui/core";
import type { InputRenderable, Renderable, TextNodeRenderable } from "@opentui/core";
import { describe, expect, it, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import { rendererFixture } from "../../helpers/tree.ts";

/** An element of `tag` that has `options`, and then loses the option `name`. */
async function without(tag: string, options: Record<string, unknown>, name: string) {
	const fixture = await rendererFixture(30, 6);
	const element = fixture.element(tag, options);
	await fixture.frame();
	fixture.renderer.removeAttribute(element, name);
	return { ...fixture, node: element };
}

describe("an option that is taken back", () => {
	it("gives an input its value, and the length it takes, back", async () => {
		const value = await without("input", { value: "abc", width: 10 }, "value");
		expect(value.node.renderable).toHaveProperty("value", "");
		const length = await without("input", { maxLength: 2, width: 10 }, "maxLength");
		length.node.focus();
		await length.setup.mockInput.typeText("abcd");
		expect(length.node.renderable).toHaveProperty("value", "abcd");
	});

	it("gives the defaults that OpenTUI does not restore", async () => {
		const select = await without(
			"select",
			{ options: [], showDescription: false },
			"showDescription",
		);
		expect(select.node.renderable).toHaveProperty("showDescription", true);
		const code = await without("code", { content: "a", conceal: false }, "conceal");
		expect(code.node.renderable).toHaveProperty("conceal", true);
	});

	it("empties a text, a code and an ascii-font", async () => {
		for (const [tag, name] of [
			["text", "content"],
			["code", "content"],
			["ascii-font", "text"],
		] as const) {
			const { frame } = await without(tag, { [name]: "abc" }, name);
			expect(await frame()).toBe("");
		}
	});

	it("shows a text's children again once its content is gone", async () => {
		const Content = svelte`
			<script>let content = $state("content"); export const set = (next) => (content = next);</script>
			<text {content} fg="red">chil{"dren"}</text>
		`;
		const app = await start(Content);
		expect(await app.frame()).toBe("content");
		app.exports.set(undefined);
		expect(await app.frame()).toBe("children");
	});

	it("gives a flexShrink that follows the size", async () => {
		const { node } = await without("box", { width: 4, flexShrink: 1 }, "flexShrink");
		expect((node.renderable as Renderable).getFlexShrink()).toBe(0);
	});
});

it("a number is shown where an option takes text", async () => {
	const Numbers = svelte`
		<script>let count = $state(1); export const set = (next) => (count = next);</script>
		<text content={count} />
		<input value={count} width={5} />
	`;
	const app = await start(Numbers);
	expect(await app.frame()).toBe("1\n1");
	app.exports.set(2);
	expect(await app.frame()).toBe("2\n2");
});

it("an undefined option is one that was not given", async () => {
	const Undefined = svelte`<text content={undefined}>text</text><input value={undefined} width={4} placeholder="hint" />`;
	expect(await (await start(Undefined)).frame()).toBe("text\nhint");
});

it("an option is given to OpenTUI once", async () => {
	const { element } = await rendererFixture();
	const parsed = vi.fn();
	const keyBindings = new Proxy([{ name: "x", action: "submit" }], {
		get(target, key, receiver) {
			if (key === Symbol.iterator) {
				parsed();
			}
			return Reflect.get(target, key, receiver);
		},
	});
	element("input", { keyBindings });
	expect(parsed).toHaveBeenCalledOnce();
});

it("the options a constructor ignores are written", async () => {
	const { element } = await rendererFixture();
	const box = element("box", { focusable: true, translateX: 2, border: false, borderColor: "red" });
	const input = element("input", { focused: true });
	expect(box.renderable).toMatchObject({ focusable: true, translateX: 2, border: false });
	expect((input.renderable as InputRenderable).focused).toBe(true);
});

it("the attributes of a <b> add to its own", async () => {
	const { renderer, element } = await rendererFixture();
	const bold = element("b", { attributes: TextAttributes.DIM }, element("text"));
	// Boundary: an inline element's object is a text node.
	const node = bold.renderable as TextNodeRenderable;
	expect(node.attributes).toBe(TextAttributes.DIM | TextAttributes.BOLD);
	renderer.removeAttribute(bold, "attributes");
	expect(node.attributes).toBe(TextAttributes.BOLD);
});

it("class and style in a spread say that there is no CSS", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	const Spread = svelte`<script>let { rest } = $props();</script><text {...rest}>x</text>`;
	await start(Spread, { rest: { class: "a", style: "color: red", fg: "red" } });
	const said = warn.mock.calls.map(([message]) => String(message).split(" ")[0]);
	expect(said).toEqual(["class", "style"]);
	warn.mockRestore();
});
