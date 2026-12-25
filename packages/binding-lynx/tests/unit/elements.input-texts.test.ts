import { describe, expect, it } from "@rstest/core";

import { ElementNode } from "../../src/background/elements/element-node.ts";
import { InputTexts } from "../../src/background/elements/inputs.ts";

describe("a field's text", () => {
	it("is let go with its element: the next to have the number starts with none", () => {
		const texts = new InputTexts();
		const field = new ElementNode("input");
		field.elementId = 5;
		texts.invoked(field, "setValue", { value: "old" });

		texts.forget(5);

		expect(texts.written(field, "new")).toBe("");
	});

	it("is the one from before after two calls of setValue that Lynx refused", () => {
		const texts = new InputTexts();
		const field = new ElementNode("input");
		field.elementId = 5;
		texts.drawn(field, new Map([["value", "app"]]));
		const refuseFirst = texts.invoked(field, "setValue", { value: "one" });
		const refuseSecond = texts.invoked(field, "setValue", { value: "two" });

		refuseFirst?.();
		refuseSecond?.();

		expect(texts.first(field)).toBe("app");
	});
});
