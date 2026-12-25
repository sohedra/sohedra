import type { MainThreadElementLynx } from "../functions/main-thread-element.ts";
import { MainThreadFunctions } from "../functions/main-thread-function.ts";
import type { ElementFunctions } from "../lynx/element-functions.ts";
import { Animations } from "./animations.ts";
import type { ElementTreeLynx } from "./element-tree.ts";
import { Flattening } from "./flattening.ts";
import { InlineStyles } from "./inline-styles.ts";
import type { InlineStylesLynx } from "./inline-styles.ts";
import type { InputFields } from "./inputs.ts";

/** What the page keeps of its elements, whichever run made them. */
export interface PageElements {
	/** The `flatten` of each element, held for an element asked a UI method. */
	readonly flattening: Flattening;
	/** The inline styles, which code styles outlast Svelte's writes in. */
	readonly inlineStyles: InlineStyles;
	readonly inputs: InputFields;
	readonly animations: Animations;
	readonly functions: MainThreadFunctions;
}

/** What the page's element stores use of the main thread's globals. */
export type PageElementsLynx = ElementTreeLynx &
	InlineStylesLynx &
	MainThreadElementLynx &
	Pick<ElementFunctions, "__ElementAnimate">;

/**
 * Makes what a page keeps of its elements. `changed` is called when a main-thread function or an
 * animation changed an element, and `report` with what a function throws.
 */
export function pageElements(
	lynx: PageElementsLynx,
	changed: () => void,
	report: (error: unknown) => void,
): PageElements {
	const flattening = new Flattening(lynx);
	const inlineStyles = new InlineStyles(lynx);
	const inputs: InputFields = new WeakMap();
	const animations = new Animations({
		lynx,
		flattening,
		hear: (element, name, around) => {
			functions.hear(element, { bindType: "bindEvent", name }, around);
		},
		changed,
	});
	const functions = new MainThreadFunctions({
		lynx,
		flattening,
		inlineStyles,
		inputs,
		animations,
		changed,
		report,
	});
	return { flattening, inlineStyles, inputs, animations, functions };
}
