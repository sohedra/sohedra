// What an app's markup may say. Svelte's tools check `<view ontap={f} />` as the call
// `svelteLynx.createElement("view", { ontap: f })`, so `pnpm check` checks these.

import { on } from "svelte/events";

import { host, mainThreadRef, PanGesture, page } from "../../src/background/index.ts";
import type { LynxElement } from "../../src/background/index.ts";
import type { LynxEvent } from "../../src/types/markup.ts";

declare module "../../src/types/elements.ts" {
	interface LynxElements {
		/** An element of the app's own. */
		"my-map": LynxCommonAttributes & { zoom: number };
	}
	interface LynxMethods {
		/** A method of its own. */
		zoomTo: { params: { level: number }; result: number };
	}
}

const { createElement } = svelteLynx;
declare const name: string;

export const element: LynxElement = createElement("view", {
	class: ["card", { selected: true }],
	style: "padding: 8px",
	"data-row": 1,
	flatten: false,
	ontap: (event) => event.detail.x.toFixed() + event.currentTarget.uid,
	onlongpress: (event) => event.currentTarget.contains(event.target),
	oncatchtouchstart: (event) => event.touches.length,
	ontouchmovecapture: (event) => event.changedTouches.length,
	onglobaltap: (event) => event.target.dataset["row"],
	"main-thread:ontap": (event) => {
		event.currentTarget.setStyleProperty("opacity", 0.5);
		event.stopPropagation();
	},
	"main-thread:onglobaltap": (event) => event.detail.y.toFixed(),
	"main-thread:ref": mainThreadRef(),
	"main-thread:gesture": new PanGesture(),
	[Symbol()]: (attached: LynxElement) => void attached.invoke("boundingClientRect"),
});
createElement("scroll-view", {
	onscroll: (event) => event.detail.scrollTop.toFixed(),
	"main-thread:onscroll": (event) => event.detail.scrollTop.toFixed(),
});
createElement("text", { "text-maxline": 2 });
createElement("text", { "text-maxline": "2" });
createElement("list-item", { "item-key": 5 });
createElement("input", { value: 3, oninput: (event) => event.detail.value.trim() });
createElement("markdown", { content: "", onimagetap: (event) => event.detail.url.trim() });
createElement("my-map", { zoom: 3 });
createElement(name, { ontap: () => {} });

on(page, "tap", (event) => event.detail.x.toFixed(), { capture: true });
page.addEventListener("tap", (event) => event.detail.x.toFixed());
page.addEventListener("catchtap", (event: LynxEvent<{ x: number }>) => event.detail.x);
on(element, "scroll", (event: LynxEvent<{ scrollTop: number }>) => event.detail.scrollTop);
on(host, "onWindowResize", (width, height) => width * height);
on(host, "themechanged", (theme: string) => theme.trim());
host.addEventListener("themechanged", (theme) => theme.name);

export const measured: Promise<number> = element
	.invoke("boundingClientRect", { relativeTo: "screen" })
	.then(({ width }) => width);
void element.invoke("boundingClientRect");
void element.invoke("setValue", { value: "a" });
void element.invoke("cookies.get");
void element.invoke("zoomTo", { level: 2 }).then((level) => level.toFixed());
// @ts-expect-error: Lynx has no such method.
void element.invoke("boundingRect");
// @ts-expect-error: it needs to know what to set.
void element.invoke("setValue");
// @ts-expect-error: a value is text.
void element.invoke("setValue", { value: 1 });

// @ts-expect-error: a tap has no such detail.
on(page, "tap", (event) => event.detail.scrollTop);
// @ts-expect-error: Lynx has no such element.
createElement("div", {});
// @ts-expect-error: a row needs a key.
createElement("list-item", {});
// @ts-expect-error: the app's own element needs what the app said.
createElement("my-map", {});
// @ts-expect-error: no such attribute.
createElement("view", { colour: "red" });
createElement("view", { "accessibility-traits": "button" });
createElement("view", { "accessibility-traits": "button,selected" });
createElement("view", { "accessibility-traits": "button,selected,disabled" });
// @ts-expect-error: no such trait.
createElement("view", { "accessibility-traits": "button,pressed" });
// @ts-expect-error: iOS doesn't read past a space.
createElement("view", { "accessibility-traits": "button, selected" });
// @ts-expect-error: not a number.
createElement("text", { "text-maxline": "two" });
// @ts-expect-error: Lynx's own spelling.
createElement("view", { bindtap: () => {} });
// @ts-expect-error: the web's event.
createElement("view", { onclick: () => {} });
// @ts-expect-error: a style is text.
createElement("view", { style: { color: "red" } });
// @ts-expect-error: only `mainThreadRef()` makes a ref.
createElement("view", { "main-thread:ref": () => {} });
// @ts-expect-error: a tap has no such detail.
createElement("view", { ontap: (event) => event.detail.scrollTop });
// @ts-expect-error: nothing else than an element can hold it.
export const wrong: number = createElement("view", {});
