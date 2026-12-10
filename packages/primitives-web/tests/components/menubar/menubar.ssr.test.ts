// What Menubar's server HTML holds: the menubar with its three triggers, and no menus, since each
// Portal resolves its container after mount.

import { render } from "svelte/server";
import { describe, expect, it } from "vitest";

import MenubarPage from "./fixtures/menubar-page.svelte";

describe("Menubar server render", () => {
	it("renders the menubar and its triggers with no menus", () => {
		const { body } = render(MenubarPage);

		expect(body).toMatch(/<div [^>]*role="menubar"/);
		expect(body.match(/role="menuitem"/g)).toHaveLength(3);
		expect(body).not.toContain("data-sohedra-portal");
		expect(body).not.toContain('role="menu"');
	});
});
