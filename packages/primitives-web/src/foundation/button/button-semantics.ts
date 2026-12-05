import { error, HeldKey, watch } from "@sohedra/primitives-core/foundation/kernel";
import { DEV } from "esm-env";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";

import { CompositeRootContext, InCompositeContext } from "../composite/index.js";
import {
	attachmentProps,
	dispatchSyntheticClick,
	isHTMLElement,
	makeEventPreventable,
	mergeProps,
	type Props,
} from "../kernel/index.js";

export interface ButtonOptions {
	/** Whether the button should ignore user interaction. */
	readonly disabled: boolean;
	/** Whether the element is a native `<button>`. */
	readonly native: boolean;
	/** Whether the button stays focusable while disabled. */
	readonly focusableWhenDisabled?: boolean | undefined;
	/**
	 * Whether the button is an item of a composite widget (a menu item): Space presses it on
	 * keydown, and the widget's roving focus owns its tab index.
	 * @default whether a composite widget is around the button
	 */
	readonly composite?: boolean | undefined;
	/** The tab index of a focusable element that isn't a native button. */
	readonly tabIndex?: number | undefined;
}

/** What `useButton` returns. */
export interface Button {
	/**
	 * For `Part`'s `after`: button semantics that wrap the handlers merged before them, with the
	 * button's attachment inside.
	 */
	readonly after: (merged: Props) => Props;
}

/** An event whose `currentTarget` is the element the handler is on, as Svelte types its handlers. */
type OnElement<E extends Event> = E & { currentTarget: EventTarget & Element };

/** Calls a handler another part merged in, if there is one. */
function call(handler: unknown, event: Event): void {
	if (typeof handler === "function") {
		handler(event);
	}
}

/**
 * The props that keep a disabled element focusable or not:
 * `aria-disabled` or the `disabled` attribute, the tab index outside a composite, and a keydown
 * that blocks every key but Tab on a focusable disabled element.
 */
export function focusableWhenDisabledProps(options: ButtonOptions): Props {
	const { disabled, native, focusableWhenDisabled } = options;
	const composite = options.composite ?? false;
	const focusableComposite = composite && focusableWhenDisabled !== false;
	const nonFocusableComposite = composite && focusableWhenDisabled === false;
	const tabIndex = options.tabIndex ?? 0;
	const props: Props = {
		// Allow tabbing away from focusable disabled elements.
		onkeydown(event: KeyboardEvent) {
			if (options.disabled && options.focusableWhenDisabled && event.key !== "Tab") {
				event.preventDefault();
			}
		},
	};
	if (!composite) {
		props.tabindex = !native && disabled && !focusableWhenDisabled ? -1 : tabIndex;
	}
	if ((native && (focusableWhenDisabled || focusableComposite)) || (!native && disabled)) {
		props["aria-disabled"] = disabled;
	}
	if (native && (!focusableWhenDisabled || nonFocusableComposite)) {
		props.disabled = disabled;
	}
	return props;
}

/**
 * Button semantics, native or not: Enter and Space on non-buttons, disabled handling and
 * focusability; a composite item (a menu item, any button inside a toolbar) presses on Space
 * keydown and leaves its tab index to the widget. A held key's auto-repeats press the button only
 * if the key went down on it. `after` goes last in a part's merge chain: it wraps the handlers
 * before it.
 */
export function useButton(buttonOptions: () => ButtonOptions): Button {
	const heldKey = new HeldKey();
	// A button inside a composite widget (a toolbar) is one of its items unless it says otherwise.
	const inComposite = InCompositeContext.current() || CompositeRootContext.getOr(null) !== null;
	const options = (): ButtonOptions => {
		const given = buttonOptions();
		return given.composite !== undefined || !inComposite ? given : { ...given, composite: true };
	};

	function after(external: Props): Props {
		const {
			onclick: externalOnClick,
			onmousedown: externalOnMouseDown,
			onkeyup: externalOnKeyUp,
			onkeydown: externalOnKeyDown,
			onpointerdown: externalOnPointerDown,
			...otherExternalProps
		} = external;

		return mergeProps(
			{
				onclick(event: MouseEvent) {
					if (options().disabled) {
						event.preventDefault();
						return;
					}
					call(externalOnClick, event);
				},
				onmousedown(event: MouseEvent) {
					if (!options().disabled) {
						call(externalOnMouseDown, event);
					}
				},
				onkeydown(event: OnElement<KeyboardEvent>) {
					const { disabled, native, composite } = options();
					if (disabled) {
						return;
					}
					if (!heldKey.accepts(event.key, event.repeat)) {
						event.preventDefault();
						return;
					}
					const preventable = makeEventPreventable(event);
					call(externalOnKeyDown, event);
					if (preventable.sohedraHandlerPrevented) {
						return;
					}
					const isCurrentTarget = event.target === event.currentTarget;
					const currentTarget = event.currentTarget;
					const isButton = isButtonElement(currentTarget);
					const isLink = !native && isValidLinkElement(currentTarget);
					const shouldClick = isCurrentTarget && (native ? isButton : !isLink);
					const isEnterKey = event.key === "Enter";
					const isSpaceKey = event.key === " ";
					const role = currentTarget.getAttribute("role");
					const isTextNavigationRole =
						role?.indexOf("menuitem") === 0 || role === "option" || role === "gridcell";

					// A composite item is pressed by Space on keydown (unless typeahead took the Space).
					if (isCurrentTarget && composite && isSpaceKey) {
						if (event.defaultPrevented && isTextNavigationRole) {
							return;
						}
						event.preventDefault();
						if (!native || isButton) {
							preventable.preventSohedraHandler();
							dispatchSyntheticClick(currentTarget, event);
						}
						return;
					}

					// Keyboard accessibility for native and non-native elements.
					if (!shouldClick || native || (!isSpaceKey && !isEnterKey)) {
						// Space activates links on keyup; prevent the page scroll it would otherwise cause.
						if (isCurrentTarget && isLink && isSpaceKey) {
							event.preventDefault();
						}
						return;
					}
					// Match native buttons: preventing the keydown's default cancels activation.
					if (event.defaultPrevented) {
						return;
					}
					event.preventDefault();
					if (isEnterKey) {
						preventable.preventSohedraHandler();
						dispatchSyntheticClick(currentTarget, event);
					}
				},
				onkeyup(event: OnElement<KeyboardEvent>) {
					const { disabled, native, composite } = options();
					if (disabled) {
						return;
					}
					const preventable = makeEventPreventable(event);
					call(externalOnKeyUp, event);
					// A composite native button was pressed on keydown: its keyup click would repeat it.
					if (
						event.target === event.currentTarget &&
						native &&
						composite &&
						isButtonElement(event.currentTarget) &&
						event.key === " "
					) {
						event.preventDefault();
						return;
					}
					if (preventable.sohedraHandlerPrevented) {
						return;
					}
					// Keyboard accessibility for non-interactive elements. Match native buttons:
					// preventing the keyup's default cancels Space activation.
					if (
						event.target === event.currentTarget &&
						!native &&
						!composite &&
						!event.defaultPrevented &&
						event.key === " "
					) {
						preventable.preventSohedraHandler();
						dispatchSyntheticClick(event.currentTarget, event);
					}
				},
				onpointerdown(event: PointerEvent) {
					if (options().disabled) {
						event.preventDefault();
						return;
					}
					call(externalOnPointerDown, event);
				},
				onfocus() {
					heldKey.reset();
				},
			},
			options().native ? { type: "button" } : { role: "button" },
			focusableWhenDisabledProps(options()),
			otherExternalProps,
			attached,
		);
	}

	/**
	 * A focusable disabled composite item that another part made natively disabled (a disabled
	 * Toolbar.Button rendering a Menu.Trigger) clears `disabled`, so it stays focusable. In
	 * development, then checks that the rendered element matches `native`.
	 */
	const attach: Attachment<Element> = (element) => {
		if (untrack(options).composite) {
			// Keeps a focusable disabled composite item focusable when another part disabled it natively.
			watch(
				[() => options().disabled, () => focusableWhenDisabledProps(options()).disabled],
				([disabled, disabledAttribute]) => {
					if (
						disabled &&
						disabledAttribute === undefined &&
						isButtonElement(element) &&
						element.disabled
					) {
						element.disabled = false;
					}
				},
			);
		}
		if (!DEV) {
			return;
		}
		const native = untrack(options).native;
		const isButtonTag = isButtonElement(element);
		if (native && !isButtonTag) {
			error(
				"A component that acts as a button expected a native <button> because the",
				"`nativeButton` prop is true. Rendering a non-<button> removes native button",
				"semantics, which can impact forms and accessibility. Use a real <button> in the",
				"`render` snippet, or set `nativeButton` to `false`.",
			);
		} else if (!native && isButtonTag) {
			error(
				"A component that acts as a button expected a non-<button> because the `nativeButton`",
				"prop is false. Rendering a <button> keeps native behavior while Sohedra applies",
				"non-native attributes and handlers, which can add unintended extra attributes (such",
				"as `role` or `aria-disabled`). Use a non-<button> in the `render` snippet, or set",
				"`nativeButton` to `true`.",
			);
		}
	};

	// Made once, so the attachment stays attached while the props are merged again.
	const attached = attachmentProps(attach);

	return { after };
}

function isButtonElement(element: Element | null): element is HTMLButtonElement {
	return isHTMLElement(element) && element.tagName === "BUTTON";
}

function isValidLinkElement(element: Element | null): element is HTMLAnchorElement {
	return (
		isHTMLElement(element) &&
		element.tagName === "A" &&
		Boolean((element as HTMLAnchorElement).href)
	);
}
