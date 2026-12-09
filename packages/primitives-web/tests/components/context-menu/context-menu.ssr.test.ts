// What ContextMenu's server HTML holds: the trigger area only, since the Portal resolves its
// container after mount.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import ContextMenuPage from "./fixtures/context-menu-page.svelte";

describe("ContextMenu server render", () => {
	it("renders the trigger area with no popup", () => {
		const { body } = render(ContextMenuPage);

		expect(body).toContain('data-testid="trigger"');
		expect(body).toContain("Right-click here");
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain('role="menu"');
	});
});
