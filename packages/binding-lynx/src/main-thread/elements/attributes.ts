import { attributeText } from "../../shared/elements/attributes.ts";
import type { ElementFunctions, EngineElement } from "../lynx/element-functions.ts";
import type { PageElements } from "./element-stores.ts";

/** Sets an attribute through the element function Lynx keeps it with. */
export function setAttribute(
	lynx: Pick<ElementFunctions, "__AddDataset" | "__SetAttribute" | "__SetClasses" | "__SetID">,
	{ flattening, inlineStyles }: Pick<PageElements, "flattening" | "inlineStyles">,
	element: EngineElement,
	name: string,
	value: unknown,
): void {
	if (name.startsWith("data-")) {
		// Lynx removes a key whose value is `undefined`; `__SetDataset` can't.
		lynx.__AddDataset(element, name.slice("data-".length), value ?? undefined);
		return;
	}
	switch (name) {
		case "class":
			lynx.__SetClasses(element, attributeText(value) ?? "");
			return;
		case "id":
			lynx.__SetID(element, attributeText(value) ?? undefined);
			return;
		case "flatten":
			flattening.set(element, value);
			return;
		case "style":
			inlineStyles.write(
				element,
				typeof value === "object" && value !== null ? value : (attributeText(value) ?? ""),
			);
			return;
		default:
			lynx.__SetAttribute(element, name, value);
	}
}
