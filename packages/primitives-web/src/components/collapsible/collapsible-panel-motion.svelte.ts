import type { CollapsiblePanelStore } from "@sohedra/primitives-core/collapsible";
import { REASONS, Timeout } from "@sohedra/primitives-core/foundation/kernel";
import { getAbortSignal, untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import {
	attachmentProps,
	createChangeEventDetails,
	type Props,
	type StyleProp,
	webScheduler,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import {
	TransitionStatusDataAttributes,
	waitForAnimations,
} from "../../foundation/presence/index.js";
import {
	getAnimationType,
	getDimensions,
	resetLayoutStyles,
	type StyleOverride,
} from "./collapsible-panel-measure.js";
import {
	type PanelAnimationType,
	panelStep,
	persistsHiddenTransitionStyles,
	renderedSize,
} from "./collapsible-panel-rules.js";

/** The names of the CSS variables a panel's size is written to: each component's own. */
export interface CollapsiblePanelSizeVariables {
	readonly height: string;
	readonly width: string;
}

/** What `useCollapsiblePanelMotion` reads of its panel. */
export interface CollapsiblePanelMotionOptions<State> {
	/** The user's `style`, which the panel's own motion overrides follow. */
	readonly style: StyleProp<State>;
}

/** What `useCollapsiblePanelMotion` returns. */
export interface CollapsiblePanelMotion<State> {
	/** For the panel's element: `hidden`, its id, its size variables and the measuring attachment. */
	readonly props: Props;
	/** The style the user's props carry: theirs, then the overrides a motion needs. */
	readonly style: (state: State) => string | undefined;
}

/**
 * A collapsible's panel on the web (Collapsible.Panel, Accordion.Panel): measures it so its size
 * variables can animate from and to pixels, reads how it animates, turns off motion where an open
 * must be instant, unmounts it once its closing animations end, and reveals it for find-in-page.
 */
export function useCollapsiblePanelMotion<State>(
	panel: CollapsiblePanelStore<WebTypes>,
	options: () => CollapsiblePanelMotionOptions<State>,
	fixed: { readonly sizeVariables: CollapsiblePanelSizeVariables },
): CollapsiblePanelMotion<State> {
	const collapsible = panel.root;

	// The element, and the restore of a temporary motion style that outlives the update that set it
	// (until the next close).
	let element: HTMLElement | null = $state.raw(null);
	let pendingRestore: (() => void) | null = null;
	// How the panel animated when its phase last changed, read from its computed styles.
	let animationType: PanelAnimationType | null = $state(null);
	// The inline overrides set while measuring or skipping motion. They are part of the style the
	// part renders, so an update that rewrites the style (new size variables) keeps them.
	let overrides: Record<string, string> = $state.raw({});

	/** Sets an inline style on the panel now, and keeps it in the rendered style until removed. */
	function overrideOn(target: HTMLElement): StyleOverride {
		return (property, value, important = false) => {
			const previousValue = target.style.getPropertyValue(property);
			const previousPriority = target.style.getPropertyPriority(property);
			target.style.setProperty(property, value, important ? "important" : "");
			overrides = { ...overrides, [property]: important ? `${value} !important` : value };
			return () => {
				const { [property]: _removed, ...remaining } = overrides;
				overrides = remaining;
				if (previousValue === "") {
					target.style.removeProperty(property);
				} else {
					target.style.setProperty(property, previousValue, previousPriority);
				}
			};
		};
	}

	function restorePendingTemporaryStyle() {
		pendingRestore?.();
		pendingRestore = null;
	}

	function setPendingTemporaryStyleRestore(restore: () => void) {
		restorePendingTemporaryStyle();
		pendingRestore = restore;
	}

	// Find-in-page: the browser removes `hidden` and measures the match while it dispatches
	// `beforematch`, before the open lands, so collapsed starting styles go at once. A canceled
	// open, or one a controlled owner ignores, is reverted in a task, then a frame.
	function onBeforeMatch(
		target: HTMLElement,
		schedule: (skip: boolean, starting: boolean) => void,
	): (event: Event) => void {
		return (event) => {
			const hadStartingStyle = target.hasAttribute(TransitionStatusDataAttributes.startingStyle);
			if (!panel.revealForMatch(createChangeEventDetails(REASONS.none, event))) {
				// Canceled: the panel stays hidden and its content searchable.
				schedule(false, false);
				return;
			}
			target.removeAttribute(TransitionStatusDataAttributes.startingStyle);
			schedule(true, hadStartingStyle);
		};
	}

	const attachPanel: Attachment<HTMLElement> = (target) => {
		element = target;

		// A temporary motion style never outlives the panel's element.
		$effect(() => () => restorePendingTemporaryStyle());

		// Each phase of an open or a close, once the update showing it is applied: the rules decide
		// what the phase needs from how the panel animates; this measures it and tells the store.
		$effect(() => {
			// Each phase, read untracked below: the open state, the mount and the transition.
			void [collapsible.open, collapsible.mounted, collapsible.transitionStatus];
			const preventOpenAnimation = panel.preventOpenAnimation;
			return untrack(() => {
				const { open, mounted, transitionStatus } = collapsible;
				// A `beforematch` open's zero duration must not make the next close look motionless.
				if (!open && pendingRestore) {
					restorePendingTemporaryStyle();
				}
				const override = overrideOn(target);
				animationType = getAnimationType(target, preventOpenAnimation);
				const phase = {
					open,
					mounted,
					transitionStatus,
					preventOpenAnimation,
					skipsOpenMotion: panel.skipsOpenMotion,
				};
				const step = panelStep(phase, animationType);
				switch (step.kind) {
					case "remember-size":
					case "measure-close":
						panel.sizeMeasured(getDimensions(target));
						return;
					case "measure-open": {
						const restoreLayoutStyles = step.resetLayout ? resetLayoutStyles(override) : undefined;
						panel.sizeMeasured(getDimensions(target));
						const restoreAnimationName = step.suppressAnimationName
							? override("animation-name", "none")
							: undefined;
						if (step.zeroDuration) {
							setPendingTemporaryStyleRestore(override(step.zeroDuration, "0s"));
						}
						if (step.skipMotion) {
							panel.skipMotion();
						}
						restoreAnimationName?.();
						return restoreLayoutStyles;
					}
					case "skip-motion":
						panel.skipMotion();
						return;
					case "measure-ending":
						panel.sizeMeasured(getDimensions(target));
						// A panel without a size finished closing at once; one that goes on restarts its keyframes.
						if (collapsible.mounted && step.restartAnimation) {
							override("animation-name", "none")();
						}
						return;
				}
			});
		});

		// Once open, the size goes back to auto (content can grow) when the open's motion settles.
		// The wait also runs for an open already settled (`motion` is null then, which the store ignores).
		$effect(() => {
			const motion = panel.motion;
			if (!(collapsible.open && collapsible.mounted && panel.transitionStatus === "idle")) {
				return;
			}
			const signal = getAbortSignal();
			untrack(() =>
				waitForAnimations(target, { waitForStartingStyleRemoved: true, signal }, () =>
					panel.motionSettled(motion),
				),
			);
		});

		// Find-in-page reveals the panel.
		$effect(() => {
			const decision = new Timeout(webScheduler);
			let cancelFrame: (() => void) | undefined;
			const schedule = (revertSkippedMotion: boolean, restoreStartingStyle: boolean) => {
				decision.start(0, () => {
					if (collapsible.open) {
						return;
					}
					cancelFrame = webScheduler.frame(() => {
						if (!panel.dropReveal(revertSkippedMotion)) {
							return;
						}
						if (restoreStartingStyle) {
							target.setAttribute(TransitionStatusDataAttributes.startingStyle, "");
						}
						target.setAttribute("hidden", "until-found");
					});
				});
			};
			// `beforematch` has no handler attribute Svelte knows, so the listener is native.
			const listener = onBeforeMatch(target, schedule);
			target.addEventListener("beforematch", listener);
			return () => {
				decision.clear();
				cancelFrame?.();
				target.removeEventListener("beforematch", listener);
			};
		});

		return () => {
			if (element === target) {
				element = null;
			}
		};
	};

	// Unmounts once the closing animations finish. One frame first, so an exit transition registered
	// a frame late (an accordion closing one item while opening another) still counts.
	$effect(() => {
		if (collapsible.open || !collapsible.mounted || panel.transitionStatus !== "ending") {
			return;
		}
		const target = element;
		if (!target) {
			// A render snippet dropped the panel while it closed: nothing is left to animate.
			untrack(panel.skipMotion);
			return;
		}
		const motion = panel.motion;
		const signal = getAbortSignal();
		return webScheduler.frame(() =>
			waitForAnimations(target, { signal }, () => panel.motionSettled(motion)),
		);
	});

	const attachment = attachmentProps(attachPanel);
	const px = (value: number | undefined) => (value === undefined ? "auto" : `${value}px`);

	return {
		get props() {
			const dimensions = renderedSize(
				!collapsible.open && collapsible.mounted,
				animationType,
				panel.renderedDimensions,
				panel.lastSize,
			);
			const { height, width } = fixed.sizeVariables;
			return {
				// A closed `hiddenUntilFound` panel keeps its collapsed transition styles.
				...(persistsHiddenTransitionStyles(panel.hiddenUntilFound, panel.hidden, animationType)
					? { [TransitionStatusDataAttributes.startingStyle]: "" }
					: {}),
				hidden: panel.hiddenUntilFound && panel.hidden ? "until-found" : panel.hidden,
				id: panel.id,
				style: `${height}: ${px(dimensions.height)}; ${width}: ${px(dimensions.width)}`,
				...attachment,
			};
		},
		style(state) {
			const user = options().style;
			const parts = [typeof user === "function" ? user(state) : user];
			for (const [property, value] of Object.entries(overrides)) {
				parts.push(`${property}: ${value}`);
			}
			if (panel.preventOpenAnimation) {
				parts.push("animation-name: none");
			}
			return parts.filter(Boolean).join("; ") || undefined;
		},
	};
}
