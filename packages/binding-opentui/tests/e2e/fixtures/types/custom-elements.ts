import { InputRenderable, TextRenderable } from "@opentui/core";
import type { RenderContext, TextOptions } from "@opentui/core";
import type { AttributesOf } from "@sohedra/svelte-opentui/elements";

export class BadgeRenderable extends TextRenderable {
	constructor(context: RenderContext, options: TextOptions & { label: string; isNew?: boolean }) {
		super(context, options);
	}
}

export class SearchRenderable extends InputRenderable {}

declare module "@sohedra/svelte-opentui/elements" {
	interface OpenTUIRenderables {
		"x-badge": BadgeRenderable;
		"x-search": SearchRenderable;
	}
	interface OpenTUIElements {
		"x-badge": AttributesOf<typeof BadgeRenderable, "x-badge">;
		"x-search": AttributesOf<typeof SearchRenderable, "x-search">;
	}
}
