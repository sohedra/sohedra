import type { KeyFacts } from "@sohedra/primitives-core/foundation/kernel";

/** What typing to jump to an item reads of the component. A part hands its store over as it is. */
export interface TypeaheadView {
	/** The trigger: focus moving between it and the popup keeps a typing session going. */
	readonly triggerElement: Element | null;
	/** The popup, by its positioned element. */
	readonly popup: { readonly positionerElement: Element | null };
	/** A key went down on the trigger or the popup: returns whether to stop it. */
	typeaheadKeyDown(input: KeyFacts, event: KeyboardEvent): boolean;
	/** Focus left the trigger or the popup; `staysInside`: it moved to the other one. */
	typeaheadFocusOut(staysInside: boolean): void;
}
