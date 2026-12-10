// The drawer entry's runtime contract: the Drawer namespace, the same from the library's entry,
// with Dialog's Trigger, Portal, Title, Description and Close, and a handle of its own.

import { describe, expect, it } from "vitest";

import { Dialog } from "#lib/components/dialog/index.js";
import * as drawerEntry from "#lib/components/drawer/index.js";
import * as library from "#lib/index.js";

describe("Drawer exports", () => {
	it("gives the same Drawer from the library and the drawer entry", () => {
		expect(library.Drawer).toBe(drawerEntry.Drawer);
		expect(Object.keys(drawerEntry.Drawer).sort()).toEqual([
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
			"SwipeArea",
			"Title",
			"Trigger",
			"Viewport",
			"VirtualKeyboardProvider",
			"createHandle",
		]);
		expect(Object.keys(drawerEntry).sort()).toEqual([
			"Drawer",
			"DrawerBackdropCssVariables",
			"DrawerBackdropDataAttributes",
			"DrawerCloseDataAttributes",
			"DrawerPopupCssVariables",
			"DrawerPopupDataAttributes",
			"DrawerSwipeAreaDataAttributes",
			"DrawerTriggerDataAttributes",
			"DrawerViewportCssVariables",
			"DrawerViewportDataAttributes",
		]);
	});

	it("reuses Dialog's Trigger, Portal, Title, Description and Close", () => {
		const { Drawer } = drawerEntry;
		expect(Drawer.Trigger).toBe(Dialog.Trigger);
		expect(Drawer.Portal).toBe(Dialog.Portal);
		expect(Drawer.Title).toBe(Dialog.Title);
		expect(Drawer.Description).toBe(Dialog.Description);
		expect(Drawer.Close).toBe(Dialog.Close);
	});

	it("brands its handle apart from Dialog's", () => {
		const handle = drawerEntry.Drawer.createHandle();
		expect(handle).toBeInstanceOf(drawerEntry.Drawer.Handle);
		expect(handle.isOpen).toBe(false);
	});
});
