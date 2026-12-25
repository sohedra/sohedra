import { TextAttributes } from "@opentui/core";
import type { TextNodeRenderable } from "@opentui/core";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import { start } from "../../helpers/app.ts";
import { rendererFixture } from "../../helpers/tree.ts";

describe("an attribute", () => {
	it("set once the element has its renderable, reaches it", async () => {
		const { renderer, element, frame } = await rendererFixture();
		const box = element("box", { border: true, width: 4, height: 3 });
		renderer.setAttribute(box, "width", 6);
		expect(await frame()).toBe("┌────┐\n│    │\n└────┘");
	});

	it("removed, gives the renderable its default back", async () => {
		const { renderer, element, text, frame } = await rendererFixture();
		const box = element("box", { flexDirection: "row" });
		text("a", element("text", {}, box));
		text("b", element("text", {}, box));
		expect(await frame()).toBe("ab");
		renderer.removeAttribute(box, "flexDirection");
		expect(await frame()).toBe("a\nb");
		expect(renderer.hasAttribute(box, "flexDirection")).toBe(false);
	});

	it("reads back as text, and a missing one as null", async () => {
		const { renderer, element } = await rendererFixture();
		const box = element("box", { width: 4 });
		expect(renderer.getAttribute(box, "width")).toBe("4");
		expect(renderer.getAttribute(box, "height")).toBeNull();
	});

	it("that OpenTUI reads only when it makes the renderable, may change until then", async () => {
		const { renderer, root } = await rendererFixture();
		const box = renderer.createElement("box");
		renderer.setAttribute(box, "buffered", false);
		renderer.setAttribute(box, "buffered", true);
		renderer.insert(root, box, null);
		expect(() => renderer.setAttribute(box, "buffered", false)).toThrow(
			expect.objectContaining({ code: "constructor_only_option" }),
		);
		expect(renderer.getAttribute(box, "buffered")).toBe("true");
	});
});

describe("an inline element", () => {
	it("styles its text, and a link takes its url from href", async () => {
		const { renderer, element, text } = await rendererFixture();
		const holder = element("text");
		const bold = element("b", {}, holder);
		text("b", bold);
		const link = element("a", { href: "https://a.example" }, holder);
		text("a", link);
		// Boundary: an inline element's OpenTUI object is a text node.
		const boldNode = bold.renderable as TextNodeRenderable;
		const linkNode = link.renderable as TextNodeRenderable;
		expect(boldNode.attributes & TextAttributes.BOLD).toBe(TextAttributes.BOLD);
		expect(linkNode.link).toEqual({ url: "https://a.example" });
		renderer.setAttribute(link, "href", "https://b.example");
		expect(linkNode.link).toEqual({ url: "https://b.example" });
		renderer.removeAttribute(link, "href");
		expect(linkNode.link).toBeUndefined();
	});
});

describe("a mistake in a prop", () => {
	it("warns of class and style from a spread, but not of missing ones", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const Spread = svelte`<script>let { props } = $props();</script><box {...props} />`;
		await start(Spread, { props: { class: undefined, style: null } });
		expect(warn).not.toHaveBeenCalled();
		await start(Spread, { props: { class: "red" } });
		expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("class has no effect"));
		warn.mockRestore();
	});

	it("warns of an option in lower case, which the types let through", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		await start(svelte`<box flexdirection="row" id="a" data-name="b" />`);
		expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("Write flexDirection"));
		warn.mockRestore();
	});
});

it("warns of an option that OpenTUI's element does not have, and names the element in an error", async () => {
	const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	onTestFinished(() => warn.mockRestore());
	await start(svelte`<text color="red">x</text>`);
	expect(warn).toHaveBeenCalledExactlyOnceWith(
		expect.stringContaining("<text> has no option color"),
	);
	await expect(start(svelte`<box><box width={-4} /></box>`)).rejects.toThrow(
		"<box>: Invalid width",
	);
});
