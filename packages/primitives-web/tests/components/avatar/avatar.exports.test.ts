// What the package entry and the avatar entry export for Avatar, and Avatar.Image's data
// attributes.
import { describe, expect, it } from "vitest";

import * as entry from "#lib/components/avatar/index.js";
import * as library from "#lib/index.js";

describe("exports", () => {
	it("gives the same Avatar parts and data attributes from the library and the avatar entry", () => {
		expect(library.Avatar).toBe(entry.Avatar);
		expect(library.AvatarImageDataAttributes).toBe(entry.AvatarImageDataAttributes);
		expect(Object.keys(entry).sort()).toEqual(["Avatar", "AvatarImageDataAttributes"]);
		expect(Object.keys(entry.Avatar).sort()).toEqual(["Fallback", "Image", "Root"]);
	});

	it("exports the Avatar.Image data attributes", () => {
		expect(entry.AvatarImageDataAttributes).toEqual({
			loading: "data-loading",
			error: "data-error",
			startingStyle: "data-starting-style",
			endingStyle: "data-ending-style",
		});
	});
});
