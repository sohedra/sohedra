import { render } from "@sohedra/svelte-lynx/testing";
import { expect, it } from "vitest";

import { byId, classesOf, tap } from "../../kit/kit-screen.js";
import RadioOrphan from "./fixtures/radio-orphan.svelte";

it("Radio.Root stays off outside a group, where there is nothing to choose", async () => {
	await render(RadioOrphan, { props: { part: "Root" } });
	await tap("radio");
	expect(classesOf("radio")).toContain("ui-unchecked");
	expect(byId("state").text).toBe("as it was");
});
