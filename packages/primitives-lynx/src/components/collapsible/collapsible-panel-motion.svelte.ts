import type { CollapsiblePanelStore, PanelDimensions } from "@sohedra/primitives-core/collapsible";
import type { LynxElement, LynxLayoutChangeEvent } from "@sohedra/svelte-lynx";
import { untrack } from "svelte";

import { attachmentProps, type LynxTypes } from "../../foundation/kernel/index.js";
import { useAnimations } from "../../foundation/presence/index.js";
import type { CollapsiblePanelMotion, CollapsiblePanelSizeVariables } from "./collapsible-types.js";

/** Whether an axis changed: a view that only moves reports its size again, rounded otherwise. */
function isResized(known: number | undefined, reported: number): boolean {
	return known === undefined || Math.abs(known - reported) >= 1;
}

/**
 * A collapsible's panel on Lynx (Collapsible.Panel, Accordion.Panel): keeps the size of its content
 * so its size variables can animate from and to pixels, and settles an open or a close once its
 * animations finish. The content sits in a view of its own, which Lynx lays out at its full size
 * while the panel around it is clamped to none.
 */
export function useCollapsiblePanelMotion(
	panel: CollapsiblePanelStore<LynxTypes>,
	fixed: { readonly sizeVariables: CollapsiblePanelSizeVariables },
): CollapsiblePanelMotion {
	const animations = useAnimations();
	let element: LynxElement | null = $state.raw(null);
	const attachment = attachmentProps((node: LynxElement) => {
		element = node;
		return () => (element = null);
	});

	// Waits for the animations of each open and close, then settles it.
	$effect(() => {
		const { motion } = panel;
		if (!motion) return;
		if (!element) {
			// A render snippet dropped the panel meanwhile: nothing is left to animate.
			untrack(() => panel.motionSettled(motion));
			return;
		}
		return animations.wait(element, () => panel.motionSettled(motion));
	});

	function onlayoutchange(event: LynxLayoutChangeEvent) {
		// A hidden panel's content reports no size at all.
		if (panel.hidden) return;
		const { height, width } = event.detail;
		const known: PanelDimensions = panel.lastSize;
		if (isResized(known.height, height) || isResized(known.width, width)) {
			panel.sizeMeasured({ height, width });
		}
	}
	const content = { style: "flex-shrink: 0", onlayoutchange };
	const px = (value: number | undefined) => (value === undefined ? "auto" : `${value}px`);

	return {
		get props() {
			const { height, width } = panel.renderedDimensions;
			const { sizeVariables } = fixed;
			return {
				style: `${sizeVariables.height}: ${px(height)}; ${sizeVariables.width}: ${px(width)}`,
				...animations.props,
				...attachment,
			};
		},
		get after() {
			return panel.preventOpenAnimation ? { style: "animation-name: none" } : undefined;
		},
		content,
	};
}
