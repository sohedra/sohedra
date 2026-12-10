// The missing-provider error: a family-wide part is named inside the reader's component, a public
// provider as given.
import { describe, expect, it } from "vitest";

import { missingProviderMessage } from "../../../src/foundation/kernel/index.js";

describe("missingProviderMessage", () => {
	it("names a family-wide part inside the reader's component", () => {
		expect(missingProviderMessage("Menu.Popup", "Positioner")).toBe(
			"Sohedra: <Menu.Popup> must be placed within <Menu.Positioner>.",
		);
	});

	it("names a public provider as given, with or without a dot", () => {
		expect(missingProviderMessage("Menu.Trigger", "Menubar")).toBe(
			"Sohedra: <Menu.Trigger> must be placed within <Menubar>.",
		);
		expect(missingProviderMessage("Menu.Item", "Menu.Root")).toBe(
			"Sohedra: <Menu.Item> must be placed within <Menu.Root>.",
		);
	});

	it("ends with the other way in when given", () => {
		expect(missingProviderMessage("Menu.Trigger", "Root", "given a handle")).toBe(
			"Sohedra: <Menu.Trigger> must be placed within <Menu.Root> or given a handle.",
		);
	});
});
