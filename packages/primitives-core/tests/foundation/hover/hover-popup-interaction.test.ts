// HoverPopupInteraction: the popup's own hover, which keeps a hover-opened popup open while hovered.
import { describe, expect, it } from "vitest";

import { HoverPopupInteraction } from "../../../src/foundation/hover/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { createHoverTrigger as setup } from "../../kit/kit-hover.js";
import { event } from "../../kit/kit-stand-ins.js";

describe("HoverPopupInteraction", () => {
	it("closes a hover-opened popup when the pointer leaves it, but not a click-opened one", () => {
		const { store, scheduler } = setup();
		const popupStore = new HoverPopupInteraction(() => ({ enabled: true, closeDelay: 30 }), {
			popup: store.popup,
			flush: () => {},
		});
		const into = { enabledTrigger: false, descendant: false };
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		popupStore.leave(event("mouseleave"), into);
		scheduler.advance(30);
		expect(store.popup.open).toBe(false);

		store.popup.setOpen(true, details(REASONS.triggerPress, "click"), { eventType: "click" });
		popupStore.leave(event("mouseleave"), into);
		scheduler.advance(30);
		expect(store.popup.open).toBe(true);
	});

	it("treats a press on a popup-opening element inside as click-like", () => {
		const { store } = setup();
		const popupStore = new HoverPopupInteraction(() => ({ enabled: true, closeDelay: 0 }), {
			popup: store.popup,
			flush: () => {},
		});
		store.popup.setOpen(true, details(REASONS.triggerHover, "mouseenter"), {
			eventType: "mouseenter",
		});
		popupStore.pressInside(true, true);
		popupStore.leave(event("mouseleave"), { enabledTrigger: false, descendant: false });
		expect(store.popup.open).toBe(true);
		popupStore.pressInside(true, false);
		popupStore.leave(event("mouseleave"), { enabledTrigger: false, descendant: false });
		expect(store.popup.open).toBe(false);
	});
});
