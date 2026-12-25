import type { StyleProperties } from "../../shared/messages/ops.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";

export type InlineStylesLynx = Pick<ElementFunctions, "__AddInlineStyle" | "__SetInlineStyles">;

interface ElementStyles {
	/** What Svelte last wrote to `style`. */
	readonly written: string | object;
	/** The properties code set, which win over `style` as a `style:` directive does. */
	readonly kept: Map<string, string>;
}

/**
 * The page's inline styles from code and from `style`. Lynx replaces every inline style when
 * `style` is written, so each write puts the code's properties back after Svelte's.
 */
export class InlineStyles {
	private readonly lynx: InlineStylesLynx;
	private readonly elements = new WeakMap<EngineElement, ElementStyles>();

	constructor(lynx: InlineStylesLynx) {
		this.lynx = lynx;
	}

	/** Svelte wrote `style`. */
	write(element: EngineElement, value: string | object): void {
		const styles: ElementStyles = { written: value, kept: this.stylesOf(element).kept };
		this.elements.set(element, styles);
		this.rewrite(element, styles);
	}

	/**
	 * Code set `properties`. A plain property goes on top of the inline style; giving one back or
	 * setting a custom property, which `__AddInlineStyle` can't, writes the whole style again.
	 */
	set(element: EngineElement, properties: StyleProperties): void {
		const styles = this.stylesOf(element);
		let whole = false;
		for (const [name, value] of Object.entries(properties)) {
			if (value === null || value === "") {
				if (styles.kept.delete(name)) {
					whole = true;
				}
			} else {
				styles.kept.set(name, String(value));
				if (name.startsWith("--")) {
					whole = true;
				}
			}
		}
		if (whole) {
			this.rewrite(element, styles);
			return;
		}
		for (const [name, value] of Object.entries(properties)) {
			if (value !== null && value !== "") {
				this.lynx.__AddInlineStyle(element, name, String(value));
			}
		}
	}

	/**
	 * Svelte's style, then the code's: Lynx keeps the last of a property. An empty style goes as an
	 * object, since Lynx never reads empty text and would keep the custom properties it had.
	 *
	 * @workaround empty-style kind=lynx-bug delete-when="`__SetInlineStyles` with empty text clears custom properties"
	 */
	private rewrite(element: EngineElement, { written, kept }: ElementStyles): void {
		if (kept.size === 0) {
			this.lynx.__SetInlineStyles(element, written === "" ? {} : written);
			return;
		}
		if (typeof written === "object") {
			this.lynx.__SetInlineStyles(element, { ...written, ...Object.fromEntries(kept) });
			return;
		}
		const text = [written.trim(), ...[...kept].map(([name, value]) => `${name}: ${value}`)]
			.filter((part) => part !== "")
			.map((part) => (part.endsWith(";") ? part : `${part};`))
			.join(" ");
		this.lynx.__SetInlineStyles(element, text);
	}

	private stylesOf(element: EngineElement): ElementStyles {
		let styles = this.elements.get(element);
		if (styles === undefined) {
			styles = { written: "", kept: new Map() };
			this.elements.set(element, styles);
		}
		return styles;
	}
}
