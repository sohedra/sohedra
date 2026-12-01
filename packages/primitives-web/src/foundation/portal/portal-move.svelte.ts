// Moving a part's element into another container while it stays in its component tree: the move
// every Portal part makes, and the portal of a popup that never takes focus.

import { warn } from "@sohedra/primitives-core/foundation/kernel";
import { BROWSER, DEV } from "esm-env";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import { on } from "svelte/events";

import { PORTAL_ATTRIBUTE } from "../focus/index.js";
import { attachmentProps, isShadowRoot, type Props } from "../kernel/index.js";
import { PortalContext } from "./portal-context.js";
import { PortalStore } from "./portal-store.svelte.js";

/** Where a portal renders: an element or shadow root; `null` waits; `undefined` is the body. */
export type PortalContainer = HTMLElement | ShadowRoot | null | undefined;

/** A portal's options, as a plain object the part builds from its props. */
export interface PortalOptions {
	/** The container the portal moves its element into. */
	readonly container: PortalContainer;
}

// Svelte anchors around a block's only node: an empty comment or an empty text node.
function isAnchor(node: Node | null) {
	return (
		node === null ||
		((node.nodeType === 8 || node.nodeType === 3) && (node.textContent ?? "") === "")
	);
}

// The events Svelte delegates (`onclick` and the like on elements): it listens for them on the
// mount target and the document.
const DELEGATED_EVENTS = [
	"beforeinput",
	"click",
	"change",
	"dblclick",
	"contextmenu",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart",
];

// Closed shadow roots that hold portals, with how many. Module-level: one set of listeners per
// shadow root, whichever portals of this package share it.
const delegatingRoots = new WeakMap<ShadowRoot, { count: number; off: () => void }>();

/**
 * A closed shadow root hides its event path, so Svelte's delegated handlers on elements portalled
 * into it never run; Svelte's `on` on the root runs them, target to root, in Svelte's order.
 * Returns the release.
 */
function delegateInto(root: ShadowRoot): () => void {
	let entry = delegatingRoots.get(root);
	if (!entry) {
		const offs = DELEGATED_EVENTS.map((type) => on(root, type, () => {}));
		entry = { count: 0, off: () => offs.forEach((off) => off()) };
		delegatingRoots.set(root, entry);
	}
	const current = entry;
	current.count += 1;
	return () => {
		current.count -= 1;
		if (current.count === 0) {
			current.off();
			delegatingRoots.delete(root);
		}
	};
}

/**
 * Moves a part's element into another container while it stays in its component tree, as
 * `portal`, inside the `parent` portal. It is the
 * only node of its block, so Svelte's removal of the block removes exactly it; the teardown
 * removes it otherwise (an enclosing block's removal walks only the nodes left in place).
 */
export function movePortalNode(
	options: () => PortalOptions,
	portal: PortalStore,
	parent: PortalStore | null,
): PortalMove {
	// The container: the body during the first client render when the portal has no container of
	// its own, so a boundary around it renders the content in its first pass; else resolved after
	// mount (never on the server).
	let container: HTMLElement | ShadowRoot | null = $state.raw(
		BROWSER && parent === null && untrack(() => options().container) === undefined
			? document.body
			: null,
	);

	const attachPortal: Attachment<HTMLElement> = (node) => {
		const target = untrack(() => container);
		if (!target) {
			return;
		}
		if (DEV && (!isAnchor(node.previousSibling) || !isAnchor(node.nextSibling))) {
			warn(
				"The render snippet of a Portal part must render exactly one root element (the one that",
				"spreads `props`): other nodes beside it would stay behind when it moves to the container.",
			);
		}
		target.appendChild(node);
		const root = node.getRootNode();
		const release = isShadowRoot(root) && root.mode === "closed" ? delegateInto(root) : undefined;
		untrack(() => {
			portal.setPortalNode(node);
		});
		return () => {
			release?.();
			node.remove();
			if (portal.portalNode === node) {
				portal.setPortalNode(null);
			}
		};
	};

	// Resolves the container, which needs the document and the parent portal's element: after mount.
	$effect(() => {
		const prop = options().container;
		if (prop === null) {
			container = null;
			return;
		}
		container = prop ?? parent?.portalNode ?? document.body;
	});

	return {
		get container() {
			return container;
		},
		props: { [PORTAL_ATTRIBUTE]: "", ...attachmentProps(attachPortal) },
	};
}

/** A portal that only moves its element. */
export interface PortalMove {
	/**
	 * The portal element's own props: its marker and, as an attachment inside, the move into the
	 * container.
	 */
	readonly props: Props;
	/** The container the element moves into, once the document is there; `null` while it waits. */
	readonly container: HTMLElement | ShadowRoot | null;
}

/**
 * A portal that only moves its element, for a popup that never takes focus (a tooltip). It leaves
 * its content's tab order alone and isn't the portal of the popups inside it: their portals go
 * where its own would. Call during the Portal part's init.
 */
export function usePortalMove(options: () => PortalOptions): PortalMove {
	return movePortalNode(options, new PortalStore(), PortalContext.getOr(null));
}
