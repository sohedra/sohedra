// Lynx's elements for Svelte's language tools. They read the namespace that an app's tsconfig.json
// names: "svelteOptions": { "namespace": "svelteLynx" }. The package's entry brings it to every app.

import type { Snippet } from "svelte";

import type { LynxElement } from "../background/elements/element-node.ts";
import type { Page } from "../background/page/current-page.ts";
import type { Host, HostListener } from "../background/page/host-events.ts";
import type { LynxCommonAttributes, LynxCommonEvents, LynxElements } from "./elements.ts";
import type { LynxEvent } from "./markup.ts";

type Tag = keyof svelteLynx.IntrinsicElements;

/** `Name` itself for an element, or for a `string`, known only at run time; else every element. */
type KnownTag<Name extends string> = Name extends Tag ? Name : string extends Name ? Name : Tag;

type AttributesOf<Name extends string> = Name extends Tag
	? svelteLynx.IntrinsicElements[Name]
	: LynxCommonAttributes;

// What Svelte's `on` takes on Lynx, besides the web's targets.
declare module "svelte/events" {
	export function on<Type extends keyof LynxCommonEvents>(
		element: LynxElement | Page,
		type: Type,
		handler: (event: LynxCommonEvents[Type]) => unknown,
		options?: { readonly capture?: boolean },
	): () => void;
	/** An event of one kind of element, or of another spelling, as `catchtap`. */
	export function on<Event extends LynxEvent>(
		element: LynxElement | Page,
		type: string,
		handler: (event: Event) => unknown,
		options?: { readonly capture?: boolean },
	): () => void;
	export function on(host: Host, name: string, listener: HostListener): () => void;
}

declare global {
	namespace svelteLynx {
		interface IntrinsicElements extends LynxElements {
			"svelte:options": { runes?: boolean; preserveWhitespace?: boolean };
			"svelte:boundary": {
				onerror?: ((error: unknown, reset: () => void) => void) | null;
				failed?: Snippet<[error: unknown, reset: () => void]> | null;
				pending?: Snippet | null;
			};
		}

		/** The element that an action (`use:`) gets. */
		function mapElementTag(tag: string): LynxElement;

		// One signature for each number of arguments, or an error tells of every one of them in place of
		// the wrong attribute.
		function createElement<Name extends string>(
			tag: KnownTag<Name> | null | undefined,
			attributes: AttributesOf<Name>,
		): LynxElement;
		function createElement<Name extends string, Actions>(
			tag: KnownTag<Name> | null | undefined,
			actions: Actions,
			attributes: Actions & AttributesOf<Name>,
		): LynxElement;
	}
}
