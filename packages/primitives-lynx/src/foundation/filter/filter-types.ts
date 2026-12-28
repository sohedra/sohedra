import type {
	FilterInputModality,
	FilterKeyAction,
} from "@sohedra/primitives-core/foundation/filter";
import type { KeyFacts, PlatformEvent, REASONS } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type { LynxElement, LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

import type { PressEvent } from "../button/index.js";
import type { LynxTypes, Props } from "../kernel/index.js";

/** The options of a text filter: the collator's, and its locale. */
export interface TextFilterOptions extends Intl.CollatorOptions {
	/** The locale to use for string comparison. Lynx has no language's own rules: texts compare the same in every one. */
	locale?: Intl.LocalesArgument | undefined;
}

/** Where the caret is in a filter's text. */
export interface FilterCaret {
	readonly atStart: boolean;
	readonly atEnd: boolean;
}

/** What `useFilterInput` reads of the list it filters: a Select's or a Menu's filter. */
export interface FilterInputView {
	readonly query: { readonly shown: string };
	readonly modality: Pick<FilterInputModality, "keyDown" | "pointer" | "blurred">;
	/** What a key does while the field has the keyboard. */
	keyAction(input: KeyFacts, hasText: boolean, caret: FilterCaret): FilterKeyAction;
	/** The user changed the text. */
	edit(text: string, event: PlatformEvent<LynxTypes, typeof REASONS.inputChange>): void;
	inputFocused(fromItem: boolean, refocusing: boolean): void;
	setInputElement(element: LynxElement | null): void;
}

/** What the trigger and the popup of a list that filters read of it. */
export interface FilterPopupView {
	readonly filter: { readonly inputElement: LynxElement | null } | null;
	readonly popup: Pick<PopupView<LynxTypes>, "open" | "popupElement" | "tree" | "nodeId">;
	/** An arrow on the trigger moves through the list. */
	onArrow(event: LynxKeyEvent): void;
}

/** What the part tells `useFilterInput`, from its options function. */
export interface FilterInputOptions {
	/** Whether the field takes nothing from the user. */
	readonly disabled: boolean;
	/** Does what a key asks of the list. */
	readonly onAction: (action: FilterKeyAction, event: PressEvent | LynxEvent) => void;
}

/** What `useFilterInput` returns, for the field. */
export interface FilterInput {
	readonly props: Props;
}
