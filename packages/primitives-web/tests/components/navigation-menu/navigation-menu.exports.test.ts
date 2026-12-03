// The navigation-menu entry's runtime contract: the NavigationMenu namespace (13 parts) and the
// data-attribute and CSS-variable groups.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/navigation-menu/index.js";
import * as library from "#lib/index.js";

describe("NavigationMenu exports", () => {
	it("gives the same NavigationMenu from the library and the navigation-menu entry", () => {
		expect(library.NavigationMenu).toBe(entry.NavigationMenu);
		expect(Object.keys(entry.NavigationMenu).sort()).toEqual([
			"Arrow",
			"Backdrop",
			"Content",
			"Icon",
			"Item",
			"Link",
			"List",
			"Popup",
			"Portal",
			"Positioner",
			"Root",
			"Trigger",
			"Viewport",
		]);
		expect(Object.keys(entry).sort()).toEqual([
			"NavigationMenu",
			"NavigationMenuArrowDataAttributes",
			"NavigationMenuBackdropDataAttributes",
			"NavigationMenuContentDataAttributes",
			"NavigationMenuIconDataAttributes",
			"NavigationMenuLinkDataAttributes",
			"NavigationMenuPopupCssVariables",
			"NavigationMenuPopupDataAttributes",
			"NavigationMenuPositionerCssVariables",
			"NavigationMenuPositionerDataAttributes",
			"NavigationMenuTriggerDataAttributes",
		]);
	});

	it("exposes the attribute and variable names", () => {
		expect(entry.NavigationMenuContentDataAttributes.activationDirection).toBe(
			"data-activation-direction",
		);
		expect(entry.NavigationMenuPopupCssVariables).toEqual({
			popupWidth: "--popup-width",
			popupHeight: "--popup-height",
		});
		expect(entry.NavigationMenuPositionerDataAttributes.instant).toBe("data-instant");
	});
});
