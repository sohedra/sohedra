import type { LynxElement } from "@sohedra/svelte-lynx";
import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/dialog/index.js";
import type {
	Dialog,
	DialogPopupProps,
	DialogRootChangeEventReason,
	DialogRootProps,
	DialogTriggerProps,
} from "../../../src/index.js";

describe("Dialog's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Dialog).sort()).toEqual([
			"Backdrop",
			"Close",
			"Description",
			"Handle",
			"Popup",
			"Portal",
			"Root",
			"Title",
			"Trigger",
			"Viewport",
			"createHandle",
		]);
	});

	it("type the change's details in the Root namespace and flat", () => {
		expectTypeOf<Dialog.Root.ChangeEventReason>().toEqualTypeOf<DialogRootChangeEventReason>();
		expectTypeOf<DialogRootChangeEventReason>().toEqualTypeOf<
			| "trigger-press"
			| "outside-press"
			| "escape-key"
			| "close-press"
			| "focus-out"
			| "imperative-action"
			| "none"
		>();
		type Details = Parameters<NonNullable<DialogRootProps["onOpenChange"]>>[1];
		expectTypeOf<Details["trigger"]>().toEqualTypeOf<LynxElement | undefined>();
	});

	it("type the payload from the trigger to the root's children", () => {
		expectTypeOf<DialogTriggerProps<number>["payload"]>().toEqualTypeOf<number | undefined>();
		type Children = NonNullable<DialogRootProps<number>["children"]>;
		expectTypeOf<Parameters<Children>[0]>().toEqualTypeOf<{ payload: number | undefined }>();
	});

	it("take an element, a function or a boolean for the popup's focus", () => {
		expectTypeOf<LynxElement>().toExtend<DialogPopupProps["initialFocus"]>();
		expectTypeOf<false>().toExtend<DialogPopupProps["finalFocus"]>();
		expectTypeOf<(input: "touch") => void>().not.toExtend<DialogPopupProps["initialFocus"]>();
	});
});
