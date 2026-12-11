// NavigationMenuContentStore on the fake platform: where a content renders (in place, in the
// Viewport, or nowhere), and the previous item's content staying mounted, inert, while it exits.
import { flushSync } from "svelte";
import { describe, expect, it } from "vitest";

import {
	NavigationMenuContentStore,
	NavigationMenuStore,
} from "../../../src/components/navigation-menu/index.js";
import { bound, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { element } from "../../kit/kit-stand-ins.js";

function setup() {
	const platform = createFakePlatform();
	const props = $state({ value: undefined as unknown });
	const store = new NavigationMenuStore(
		() => ({
			defaultValue: undefined,
			onValueChange: undefined,
			onOpenChangeComplete: undefined,
			delay: undefined,
			closeDelay: undefined,
			orientation: undefined,
		}),
		{
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			defaultPopupId: "menu",
			tree: null,
			platform,
			parent: null,
			nodeId: "node",
			parentNodeId: null,
		},
	);
	root(() => store.connect());
	flushSync();
	return { store, platform };
}

const press = () => changeDetails(REASONS.triggerPress, "click");

describe("NavigationMenuContentStore", () => {
	it("renders in place while kept mounted without a Viewport, then in the Viewport", () => {
		const { store, platform } = setup();
		const props = $state({ itemValue: "a", keepMounted: true });
		const content = new NavigationMenuContentStore(() => props, {
			root: store,
			scheduler: platform.scheduler,
		});
		root(() => content.connect());
		flushSync();
		expect(content.placement).toBe("inline");
		store.setViewportElement(element("viewport"));
		flushSync();
		expect(content.placement).toBe("viewport");
		expect(content.hidden).toBe(true);
		store.setViewportElement(null);
		flushSync();
		// A content that reached a Viewport stays out of the list.
		expect(content.placement).toBe("none");
	});

	it("keeps the previous item's content mounted, inert, while it exits", () => {
		const { store, platform } = setup();
		store.setViewportElement(element("viewport"));
		const a = $state({ itemValue: "a", keepMounted: false });
		const content = new NavigationMenuContentStore(() => a, {
			root: store,
			scheduler: platform.scheduler,
		});
		root(() => content.connect());
		store.setValue("a", press());
		flushSync();
		expect(content.open).toBe(true);
		expect(content.state.transitionStatus).toBe("starting");
		platform.scheduler.runFrames();
		flushSync();
		store.setValue("b", press());
		flushSync();
		expect(content.exiting).toBe(true);
		expect(content.inert).toBe(true);
		content.setFocusInside(true);
		expect(content.inert).toBe(false);
		content.presence.complete();
		flushSync();
		expect(content.mounted).toBe(false);
		expect(content.placement).toBe("none");
	});
});
