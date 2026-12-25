import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";

/**
 * The `flatten` of the page's elements. Lynx gives a plain `<view>` no UI (layout-only), so a UI
 * method on it fails with code 6, and on Android draws it into its parent (flattened). An element
 * called or animated is held at `flatten` false for good, which gives it a UI at the next flush.
 *
 * @workaround view-without-ui kind=lynx-gap delete-when="a plain `<view>` takes UI methods, animations and gestures"
 */
export class Flattening {
	private readonly lynx: Pick<ElementFunctions, "__SetAttribute">;
	private readonly held = new WeakSet<EngineElement>();

	constructor(lynx: Pick<ElementFunctions, "__SetAttribute">) {
		this.lynx = lynx;
	}

	/** The app's own `flatten`, which applies while the element isn't held. */
	set(element: EngineElement, value: unknown): void {
		if (!this.held.has(element)) {
			this.lynx.__SetAttribute(element, "flatten", value);
		}
	}

	/** Holds `element`; whether it wasn't held before. */
	hold(element: EngineElement): boolean {
		if (this.held.has(element)) return false;
		this.held.add(element);
		this.lynx.__SetAttribute(element, "flatten", false);
		return true;
	}
}
