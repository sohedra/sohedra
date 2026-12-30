import type { LynxKeyEvent, LynxTouchEvent } from "@sohedra/svelte-lynx";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/accordion/index.js";
import type {
	Accordion,
	AccordionItemProps,
	AccordionRootChangeEventDetails,
	AccordionRootProps,
	AccordionTriggerProps,
} from "../../../src/index.js";

describe("Accordion's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Accordion).sort()).toEqual([
			"Header",
			"Item",
			"Panel",
			"Root",
			"Trigger",
		]);
	});

	it("type the value and the details of its change", () => {
		type Change = NonNullable<AccordionRootProps<number>["onValueChange"]>;
		expectTypeOf<Parameters<Change>[0]>().toEqualTypeOf<number[]>();
		expectTypeOf<Parameters<Change>[1]>().toEqualTypeOf<AccordionRootChangeEventDetails>();
		expectTypeOf<Accordion.Root.ChangeEventDetails>().toEqualTypeOf<AccordionRootChangeEventDetails>();
		expectTypeOf<
			Parameters<NonNullable<AccordionItemProps["onOpenChange"]>>[1]
		>().toEqualTypeOf<Accordion.Item.ChangeEventDetails>();
	});

	it("give a press handler Lynx's events: a touch, or a desktop's key", () => {
		type PressEvent = Parameters<NonNullable<AccordionTriggerProps["ontap"]>>[0];
		expectTypeOf<LynxTouchEvent | LynxKeyEvent>().toExtend<
			Omit<PressEvent, "preventSohedraHandler" | "sohedraHandlerPrevented">
		>();
	});
});
