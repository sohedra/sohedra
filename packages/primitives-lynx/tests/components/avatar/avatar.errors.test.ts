import { render } from "@sohedra/svelte-lynx/testing";
import { describe, expect, it } from "vitest";

import AvatarOrphan from "./fixtures/avatar-orphan.svelte";

describe("A part of an avatar out of its place", () => {
	it.each(["Image", "Fallback"] as const)(
		"Avatar.%s names Avatar.Root in its error",
		async (part) => {
			await expect(render(AvatarOrphan, { props: { part } })).rejects.toThrow(
				`<Avatar.${part}> must be placed within <Avatar.Root>`,
			);
		},
	);
});
