import { fireEvent, render, type ScreenElement } from "@sohedra/svelte-lynx/testing";
import type { ComponentProps } from "svelte";

import ScrollAreaPage from "../components/scroll-area/fixtures/scroll-area-page.svelte";
import { byId } from "./kit-screen.js";

export { byId, classesOf, tap } from "./kit-screen.js";

interface ContentSize {
	readonly width?: number;
	readonly height?: number;
}

/** Lynx tells how large the content is. The viewport is 200 by 100. */
export const layOutContent = (
	{ width = 200, height = 300 }: ContentSize,
	viewport: ScreenElement = byId("viewport"),
): Promise<void> =>
	fireEvent(viewport, "contentsizechanged", { scrollWidth: width, scrollHeight: height });

/** Lynx tells of a scroll to this place, from the content's top left. */
export const scrollTo = (
	{ left = 0, top = 0 }: { readonly left?: number; readonly top?: number },
	{ width = 200, height = 300 }: ContentSize = {},
	viewport: ScreenElement = byId("viewport"),
): Promise<void> =>
	fireEvent(viewport, "scroll", {
		scrollLeft: left,
		scrollTop: top,
		scrollWidth: width,
		scrollHeight: height,
	});

/** The app's rows, 300 high in a box of 200 by 100, unless `content` says so. */
export async function draw(
	props: Partial<ComponentProps<typeof ScrollAreaPage>> = {},
	{
		platform = "Android",
		content = {},
	}: { platform?: "Android" | "iOS" | "macOS"; content?: ContentSize } = {},
) {
	const page = await render(ScrollAreaPage, { systemInfo: { platform }, props });
	await layOutContent(content);
	await fireEvent.layout(byId("viewport"), { left: 0, top: 0, width: 200, height: 100 });
	return page;
}

/** What the app is told of the scroll area. */
export const state = (): string => byId("state").text;
