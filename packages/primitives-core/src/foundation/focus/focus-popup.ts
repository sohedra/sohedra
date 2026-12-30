// A popup's focus on a platform without the web's focus guards: where it goes as the popup opens,
// what happens when it leaves or is lost, and where it returns.

import {
	createChangeEventDetails,
	type FocusFacts,
	type InteractionType,
	type OpenChangeDetails,
	type PlatformEvent,
	type PlatformTypes,
	REASONS,
	watch,
} from "../kernel/index.js";
import {
	focusChoice,
	focusedBeforeOpen,
	initialFocusTarget,
	returnFocusTarget,
	returnsFocus,
	suppressesReturnFocus,
} from "./focus-return-rules.js";
import type {
	FocusChoice,
	FocusedPlace,
	PopupFocusDeps,
	PopupFocusFacts,
	PopupFocusProps,
	PopupFocusView,
} from "./focus-types.js";

const NOWHERE = { element: null, place: "elsewhere" } as const;

/** The elements focused before a popup opened, for each platform's focus, the newest first. */
const histories = new WeakMap<object, unknown[]>();
const HISTORY_LENGTH = 20;

/** Boundary: one platform's focus record holds that platform's elements. */
function remembered<E>(focus: { readonly element: E | null }): E[] {
	return (histories.get(focus) ?? []) as E[];
}

function remember<E>(focus: { readonly element: E | null }, element: E | null): void {
	if (element !== null) {
		const others = remembered(focus).filter((other) => other !== element);
		histories.set(focus, [element, ...others].slice(0, HISTORY_LENGTH));
	}
}

/**
 * Moves focus into a popup as it opens and back as it closes, closes one that doesn't trap focus once
 * focus leaves it, and keeps focus in the popup when the focused element inside goes away. What Tab
 * does is the platform's.
 */
export class PopupFocus<T extends PlatformTypes = PlatformTypes> {
	// 1. Inputs
	readonly #props: () => PopupFocusProps;
	readonly #popup: PopupFocusView<T>;
	readonly #platform: PopupFocusDeps<T>["platform"];
	readonly #facts: PopupFocusFacts<T>;
	readonly #focus: FocusFacts<T>;

	// 3. State. Nothing renders these: they are the opening that is running.
	/** Focus already moves elsewhere, so the close returns none. */
	#suppressed = false;
	#closeInput: InteractionType = "";
	/** The element that had focus last, and where that was then: it may have left the app since. */
	#last: { readonly element: T["element"] | null; readonly place: FocusedPlace } = NOWHERE;
	/** The trigger the popup belongs to: it may move to another, or come after it opened. */
	#anchor: T["element"] | null = null;
	/** Whether code opened the popup: focus then returns to what had it before. */
	#programmatic = false;
	/** The popups around it that were open once it was. */
	#around: readonly { readonly open: boolean }[] = [];
	/** The return of focus that is due, dropped if the popup opens again first. */
	#due: object | null = null;

	/** Pure: reads no context. `props` is called when focus moves, so they may change freely. */
	constructor(props: () => PopupFocusProps, deps: PopupFocusDeps<T>) {
		this.#props = props;
		this.#popup = deps.popup;
		this.#platform = deps.platform;
		this.#facts = deps.facts;
		this.#focus = deps.platform.focus.record;
	}

	#choice(value: unknown, input: InteractionType): FocusChoice<T["element"]> {
		const target: unknown = typeof value === "function" ? value(input) : value;
		return focusChoice(target, this.#facts.elementOf(target));
	}

	#isInside(element: T["element"] | null): boolean {
		const { tree, nodeId, positionerElement, popupElement } = this.#popup;
		const { contains } = this.#platform.tree;
		return (
			contains(positionerElement, element) ||
			contains(popupElement, element) ||
			(tree !== null &&
				tree
					.children(nodeId, { includeClosed: true })
					.some((node) => contains(node.context?.popupElement, element)))
		);
	}

	/** The popup is open with its element: returns what its close runs. */
	#opened(popupElement: T["element"]): () => void {
		const popup = this.#popup;
		const anchor = popup.anchorElement;
		this.#anchor = anchor;
		this.#due = null;
		this.#programmatic = popup.openMethod === null;
		const before = this.#isInside(this.#focus.element) ? null : this.#focus.element;
		const previous = focusedBeforeOpen({
			programmatic: this.#programmatic,
			anchor,
			focused: before,
		});
		remember(this.#focus, previous);
		this.#suppressed = false;
		this.#closeInput = "";
		this.#last = this.#seen(this.#focus.element);

		this.#around = [];
		const cancelInitial = this.#facts.whenShown(() => {
			// Only now is a popup in the tree that mounted with this opening.
			const { tree, nodeId } = popup;
			const outer = tree?.ancestors(nodeId).flatMap(({ context }) => context ?? []) ?? [];
			this.#around = outer.filter(({ open }) => open);
			void this.#focusInitial(popupElement);
		});
		const stopFollowing = popup.events.on("openchange", this.#openChanged);
		return () => {
			cancelInitial();
			stopFollowing();
			this.#return(previous);
		};
	}

	async #focusInitial(popupElement: T["element"]): Promise<void> {
		const popup = this.#popup;
		const choice = this.#choice(
			popup.resolveInitialFocus(this.#props().initialFocus),
			popup.openMethod ?? "",
		);
		// Asked only if it is needed: a platform may have to wait for the answer.
		const fallback =
			choice === true
				? ((await this.#facts.firstStop(popupElement)) ?? popupElement)
				: popupElement;
		const target = initialFocusTarget<T["element"]>({
			choice,
			focusedInside: this.#isInside(this.#focus.element),
			newerRequest: false,
			fallback: () => fallback,
		});
		// The popup may have closed while the platform looked for the element.
		if (target && popup.open) {
			this.#platform.focus.focus(target);
		}
	}

	#openChanged = (details: OpenChangeDetails<T>): void => {
		if (!details.open) {
			this.#closeInput = this.#facts.inputOf(details);
		}
		this.#suppressed = suppressesReturnFocus({
			suppressed: this.#suppressed,
			reason: details.reason,
			fromFocusGuard: this.#suppressed,
			pointerLeft: true,
			nested: details.nested,
			virtualPress: false,
			preventScrollSupported: () => true,
		});
	};

	#return(previous: T["element"] | null): void {
		// An option that is `null`, as an unset element is, is no choice.
		const finalFocus = this.#props().finalFocus ?? true;
		const attached = (element: T["element"] | null) =>
			element !== null && this.#facts.isAttached(element) ? element : null;
		const target = returnFocusTarget<T["element"]>({
			choice: this.#choice(finalFocus, this.#closeInput),
			preferPrevious: this.#programmatic,
			anchor: attached(this.#anchor),
			previous: attached(previous),
			// Not what a popup in this one had: it goes with this one.
			history: () =>
				remembered(this.#focus).find(
					(element) => attached(element) !== null && !this.#isInside(element),
				) ?? null,
		});
		const focused = this.#focus.element;
		const isExplicit = this.#props().explicitFinalFocus ?? typeof finalFocus !== "boolean";
		// A popup around this one that closed with it returns focus itself: this one's trigger goes.
		if (this.#around.some(({ open }) => !open) && !isExplicit) return;
		const returns = returnsFocus({
			cancelled: false,
			suppressed: this.#suppressed,
			explicit: isExplicit,
			onTarget: focused !== null && focused === target,
			onBody: focused === null,
			inside: this.#isInside(focused),
		});
		if (target === null || target === focused || !returns) {
			return;
		}
		const due = {};
		this.#due = due;
		const { tree, nodeId } = this.#popup;
		const outer = tree?.ancestors(nodeId).map(({ context }) => context?.popupElement) ?? [];
		this.#facts.whenHidden(() => {
			const now = this.#focus.element;
			// A popup around this one takes the focus itself once the element with it goes.
			const hasMoved = now !== null && now !== focused && !outer.includes(now);
			if (this.#due === due && this.#facts.isAttached(target) && (isExplicit || !hasMoved)) {
				this.#platform.focus.focus(target);
			}
		});
	}

	#seen(element: T["element"] | null) {
		const isOnTrigger = this.#platform.tree.contains(this.#popup.anchorElement, element);
		const elsewhere: FocusedPlace = isOnTrigger ? "trigger" : "elsewhere";
		return { element, place: this.#isInside(element) ? ("popup" as const) : elsewhere };
	}

	/** Focus moved to `element` (`null`: to nothing) while the popup is open. */
	#moved(element: T["element"] | null): void {
		const popup = this.#popup;
		const last = this.#last;
		this.#last = this.#seen(element);
		if (element === null) {
			// The focused element went away: the popup takes focus in its place.
			const isGone = last.element !== null && !this.#facts.isAttached(last.element);
			if (last.place === "popup" && isGone && popup.popupElement) {
				this.#platform.focus.focus(popup.popupElement);
			}
			return;
		}
		const leaves =
			last.place !== "elsewhere" &&
			this.#last.place === "elsewhere" &&
			!popup.dismiss.focusStaysInTree(element);
		if (!leaves || popup.focusManagerModal || !popup.closeOnFocusOut) {
			return;
		}
		const close = () => {
			// The focus may be back in the popup by then.
			if (this.#last.place !== "elsewhere") return;
			this.#suppressed = true;
			popup.setOpen(
				false,
				createChangeEventDetails<typeof REASONS.focusOut, {}, T>(
					REASONS.focusOut,
					// Boundary: no event of these platforms says that focus left.
					this.#platform.events.none() as PlatformEvent<T, typeof REASONS.focusOut>,
				),
			);
		};
		if (this.#facts.whenLeft) {
			this.#facts.whenLeft(close);
		} else {
			close();
		}
	}

	// 5. Lifetime
	/** Follows the popup's opening and the focus record. Called once by the Popup part. */
	connect(): void {
		// Focus goes in once the popup is open with its element, and back when that ends.
		watch(
			() =>
				this.#popup.open && !this.#popup.focusManagerDisabled ? this.#popup.popupElement : null,
			(element) => (element ? this.#opened(element) : undefined),
		);
		// The last trigger the popup had while it was open is the one focus returns to.
		watch(
			() => this.#popup.open && this.#popup.anchorElement,
			(anchor) => {
				if (anchor) {
					this.#anchor = anchor;
					// One that had focus as the popup opened counts as its trigger from now on.
					this.#last = this.#seen(this.#last.element);
					this.#programmatic = this.#popup.openMethod === null;
				}
			},
		);
		// While the popup is open, each settled focus move is looked at once.
		watch(
			[() => this.#focus.element, () => this.#focus.settled],
			([element, settled]) => {
				if (settled && this.#popup.open && !this.#popup.focusManagerDisabled) {
					this.#moved(element);
				}
			},
			{ lazy: true },
		);
	}
}
