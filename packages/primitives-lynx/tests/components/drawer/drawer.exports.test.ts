import { describe, expect, expectTypeOf, it } from "vitest";

import * as entry from "../../../src/components/drawer/index.js";
import type {
	Drawer,
	DrawerRootChangeEventReason,
	DrawerRootProps,
	DrawerSnapPoint,
} from "../../../src/index.js";

describe("Drawer's exports", () => {
	it("have the parts in one namespace", () => {
		expect(Object.keys(entry.Drawer).sort()).toEqual([
			"Backdrop",
			"Close",
			"Content",
			"Description",
			"Handle",
			"Indent",
			"IndentBackground",
			"Popup",
			"Portal",
			"Provider",
			"Root",
			"Title",
			"Trigger",
			"Viewport",
			"createHandle",
		]);
	});

	it("type the change's reasons, a swipe's too, and the snap points", () => {
		expectTypeOf<Drawer.Root.ChangeEventReason>().toEqualTypeOf<DrawerRootChangeEventReason>();
		expectTypeOf<"swipe">().toExtend<DrawerRootChangeEventReason>();
		expectTypeOf<DrawerSnapPoint>().toEqualTypeOf<number | string>();
		type Heard = Parameters<NonNullable<DrawerRootProps["onSnapPointChange"]>>[0];
		expectTypeOf<Heard>().toEqualTypeOf<DrawerSnapPoint | null>();
	});
});
