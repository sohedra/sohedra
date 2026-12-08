// The element an event's target is or sits in, which `contains`, `closest` and `matches` take: an
// element, a text node's parent, an iframe's element, and nothing for a document or a window; the
// closest match inside a boundary; and the document or shadow root a node is in.
import { describe, expect, it, onTestFinished } from "vitest";

import {
	closestWithin,
	elementOf,
	getTargetElement,
	treeRoot,
} from "#lib/foundation/kernel/index.js";

function mounted(html: string) {
	const host = document.createElement("div");
	host.innerHTML = html;
	document.body.append(host);
	onTestFinished(() => host.remove());
	return host;
}

describe("elementOf", () => {
	it("is the element itself, and a text node's parent element", () => {
		const host = mounted("<p>Text</p>");
		const paragraph = host.querySelector("p")!;
		expect(elementOf(paragraph)).toBe(paragraph);
		expect(elementOf(paragraph.firstChild)).toBe(paragraph);
	});

	it("is null for a document, a window and no target", () => {
		expect(elementOf(document)).toBe(null);
		expect(elementOf(window)).toBe(null);
		expect(elementOf(null)).toBe(null);
	});

	it("is an iframe's element, which fails `instanceof` against this window's Element", () => {
		const frame = document.createElement("iframe");
		document.body.append(frame);
		onTestFinished(() => frame.remove());
		const inner = frame.contentDocument!.createElement("span");
		frame.contentDocument!.body.append(inner);

		expect(inner instanceof Element).toBe(false);
		expect(elementOf(inner)).toBe(inner);
		expect(elementOf(frame.contentWindow)).toBe(null);
	});
});

describe("getTargetElement", () => {
	it("reads the innermost target of an event dispatched on a text node or the document", () => {
		const host = mounted("<p>Text</p>");
		const paragraph = host.querySelector("p")!;
		const seen: (Element | null)[] = [];
		const record = (event: Event) => seen.push(getTargetElement(event));
		document.addEventListener("click", record);
		onTestFinished(() => document.removeEventListener("click", record));

		paragraph.firstChild!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		document.dispatchEvent(new MouseEvent("click", { bubbles: true }));

		expect(seen).toEqual([paragraph, null]);
	});
});

describe("closestWithin", () => {
	it("finds a match inside the boundary, never the boundary itself or an element around it", () => {
		const host = mounted(
			'<div id="outer" class="match"><div id="boundary" class="match"><p class="match"><span>Text</span></p><em>Other</em></div></div>',
		);
		const boundary = host.querySelector("#boundary")!;
		const paragraph = host.querySelector("p")!;

		expect(closestWithin(host.querySelector("span"), ".match", boundary)).toBe(paragraph);
		expect(closestWithin(host.querySelector("em"), ".match", boundary)).toBe(null);
		expect(closestWithin(boundary, ".match", boundary)).toBe(null);
		expect(closestWithin(host.querySelector("#outer"), ".match", boundary)).toBe(null);
	});

	it("finds a match inside the boundary across a shadow root", () => {
		const boundary = mounted("");
		const host = boundary.appendChild(document.createElement("div"));
		host.className = "match";
		const inner = host.attachShadow({ mode: "open" }).appendChild(document.createElement("span"));

		expect(closestWithin(inner, ".match", boundary)).toBe(host);
	});
});

describe("treeRoot", () => {
	it("is the document or the shadow root a node is in", () => {
		const host = mounted("<p>Text</p>");
		const shadow = host.attachShadow({ mode: "open" });
		const inner = shadow.appendChild(document.createElement("span"));

		expect(treeRoot(host.querySelector("p")!)).toBe(document);
		expect(treeRoot(inner)).toBe(shadow);
	});

	it("is null for a node outside any document", () => {
		const detached = document.createElement("div");
		detached.innerHTML = "<p>Text</p>";

		expect(treeRoot(detached)).toBe(null);
		expect(treeRoot(detached.querySelector("p")!)).toBe(null);
	});
});
