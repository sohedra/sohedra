// The tab order the kernel computes: which elements are tabbable, in which order, and which
// tabbable element sits before or after a given one, across shadow roots, slots and radio groups;
// and which elements a press activates, within a boundary or anywhere.
import { afterEach, describe, expect, it } from "vitest";

import {
	getTabbableNearElement,
	isInteractiveElement,
	isTabbable,
	tabbable,
	visuallyHidden,
	visuallyHiddenInput,
} from "#lib/foundation/kernel/index.js";

afterEach(() => {
	document.body.innerHTML = "";
});

describe("tabbable", () => {
	it("includes basic tabbable controls and excludes hidden inputs", () => {
		const button = document.createElement("button");
		const input = document.createElement("input");
		const hiddenInput = document.createElement("input");

		hiddenInput.type = "hidden";
		document.body.append(button, input, hiddenInput);

		expect(tabbable(document.body)).toEqual([button, input]);
	});

	it("includes embedded focusable elements in the tab order", () => {
		const iframe = document.createElement("iframe");

		document.body.append(iframe);

		expect(tabbable(document.body)).toContain(iframe);
	});

	it("excludes disabled controls from the tab order", () => {
		const enabledButton = document.createElement("button");
		const disabledButton = document.createElement("button");

		disabledButton.disabled = true;
		document.body.append(enabledButton, disabledButton);

		expect(tabbable(document.body)).toEqual([enabledButton]);
	});

	it("includes slotted light DOM elements in the tab order", () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const slot = document.createElement("slot");
		const button = document.createElement("button");

		shadowRoot.appendChild(slot);
		host.appendChild(button);
		document.body.appendChild(host);

		expect(tabbable(document.body)).toContain(button);
	});

	it("excludes unslotted light DOM elements from a shadow host tab order", () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const shadowButton = document.createElement("button");
		const hiddenLightButton = document.createElement("button");

		shadowRoot.appendChild(shadowButton);
		host.appendChild(hiddenLightButton);
		document.body.appendChild(host);

		const tabbableElements = tabbable(document.body);

		expect(tabbableElements).toContain(shadowButton);
		expect(tabbableElements).not.toContain(hiddenLightButton);
	});

	it("keeps the summary tabbable but excludes closed details content", () => {
		const details = document.createElement("details");
		const summary = document.createElement("summary");
		const button = document.createElement("button");

		summary.textContent = "Summary";
		button.textContent = "Hidden";
		details.append(summary, button);
		document.body.append(details);

		expect(tabbable(document.body)).toContain(summary);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("keeps only the first summary tabbable and includes details without a summary", () => {
		const closedDetails = document.createElement("details");
		const closedSummary = document.createElement("summary");
		const hiddenButton = document.createElement("button");
		const openDetails = document.createElement("details");
		const openSummary = document.createElement("summary");
		const ignoredSummary = document.createElement("summary");
		const visibleButton = document.createElement("button");
		const summarylessDetails = document.createElement("details");

		openDetails.open = true;

		closedSummary.textContent = "closed";
		openSummary.textContent = "open";
		ignoredSummary.textContent = "ignored";

		closedDetails.append(closedSummary, hiddenButton);
		openDetails.append(openSummary, ignoredSummary, visibleButton);
		summarylessDetails.textContent = "summaryless";

		document.body.append(closedDetails, openDetails, summarylessDetails);

		expect(tabbable(document.body)).toEqual([
			closedSummary,
			openSummary,
			visibleButton,
			summarylessDetails,
		]);
	});

	it("keeps aria-disabled elements in the tab order", () => {
		const element = document.createElement("div");

		element.tabIndex = 0;
		element.setAttribute("aria-disabled", "true");
		document.body.append(element);

		expect(isTabbable(element)).toBe(true);
		expect(tabbable(document.body)).toContain(element);
	});

	it("excludes elements hidden with CSS visibility from the tab order", () => {
		const button = document.createElement("button");

		button.style.visibility = "hidden";
		document.body.append(button);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("keeps visible descendants of display: contents ancestors in the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.display = "contents";
		wrapper.tabIndex = 0;
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(wrapper)).toBe(false);
		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
		expect(tabbable(document.body)).not.toContain(wrapper);
	});

	it("excludes descendants of hidden display: contents ancestors from the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.display = "contents";
		wrapper.style.visibility = "hidden";
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("keeps descendants that override ancestor visibility in the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.visibility = "hidden";
		button.style.visibility = "visible";
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
	});

	it("excludes display: contents candidates when checkVisibility reports them hidden", () => {
		const button = document.createElement("button");

		button.style.display = "contents";
		Object.defineProperty(button, "checkVisibility", {
			configurable: true,
			value: () => false,
		});
		document.body.append(button);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("excludes display: contents candidates when checkVisibility is unavailable", () => {
		const button = document.createElement("button");

		button.style.display = "contents";
		Object.defineProperty(button, "checkVisibility", {
			configurable: true,
			value: undefined,
		});
		document.body.append(button);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("excludes descendants of display: none ancestors from the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.display = "none";
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("excludes descendants of block content-visibility:hidden ancestors from the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.setProperty("content-visibility", "hidden");
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(false);
		expect(tabbable(document.body)).not.toContain(button);
	});

	it("keeps descendants of display: contents content-visibility:hidden ancestors tabbable", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.display = "contents";
		wrapper.style.setProperty("content-visibility", "hidden");
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
	});

	it("keeps descendants of inline content-visibility:hidden ancestors in the tab order", () => {
		const wrapper = document.createElement("div");
		const button = document.createElement("button");

		wrapper.style.display = "inline";
		wrapper.style.setProperty("content-visibility", "hidden");
		wrapper.append(button);
		document.body.append(wrapper);

		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
	});

	it("keeps content-visibility:hidden candidates in the tab order", () => {
		const button = document.createElement("button");

		button.style.setProperty("content-visibility", "hidden");
		document.body.append(button);

		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
	});

	it("keeps zero-size elements in the tab order", () => {
		const element = document.createElement("div");

		element.tabIndex = 0;
		element.style.width = "0";
		element.style.height = "0";
		element.style.padding = "0";
		element.style.border = "0";
		document.body.append(element);

		expect(isTabbable(element)).toBe(true);
		expect(tabbable(document.body)).toContain(element);
	});

	it("keeps visuallyHidden elements in the tab order", () => {
		const button = document.createElement("button");

		button.style.cssText = visuallyHidden;
		document.body.append(button);

		expect(isTabbable(button)).toBe(true);
		expect(tabbable(document.body)).toContain(button);
	});

	it("keeps visuallyHiddenInput elements in the tab order", () => {
		const input = document.createElement("input");

		input.type = "checkbox";
		input.style.cssText = visuallyHiddenInput;
		document.body.append(input);

		expect(isTabbable(input)).toBe(true);
		expect(tabbable(document.body)).toContain(input);
	});

	it("keeps only the checked radio in a named group", () => {
		const firstRadio = document.createElement("input");
		const checkedRadio = document.createElement("input");
		const button = document.createElement("button");

		firstRadio.type = "radio";
		firstRadio.name = "group";
		checkedRadio.type = "radio";
		checkedRadio.name = "group";
		checkedRadio.checked = true;

		document.body.append(firstRadio, checkedRadio, button);

		const tabbableElements = tabbable(document.body);

		expect(tabbableElements).not.toContain(firstRadio);
		expect(tabbableElements).toContain(checkedRadio);
		expect(tabbableElements).toContain(button);
	});

	it("keeps only the first radio when a named group has no checked item", () => {
		const firstRadio = document.createElement("input");
		const secondRadio = document.createElement("input");

		firstRadio.type = "radio";
		firstRadio.name = "group";
		secondRadio.type = "radio";
		secondRadio.name = "group";

		document.body.append(firstRadio, secondRadio);

		const tabbableElements = tabbable(document.body);

		expect(tabbableElements).toContain(firstRadio);
		expect(tabbableElements).not.toContain(secondRadio);
	});

	it("treats slotted elements inside inert shadow content as untabbable", () => {
		const host = document.createElement("div");
		const shadowRoot = host.attachShadow({ mode: "open" });
		const wrapper = document.createElement("div");
		const slot = document.createElement("slot");
		const button = document.createElement("button");

		wrapper.setAttribute("inert", "");
		wrapper.appendChild(slot);
		shadowRoot.appendChild(wrapper);
		host.appendChild(button);
		document.body.appendChild(host);

		expect(tabbable(document.body)).not.toContain(button);
	});
});

describe("getTabbableNearElement", () => {
	it.each(["shadow", "slot"] as const)(
		"finds adjacent controls around a non-tabbable anchor in a %s tree",
		(type) => {
			const before = document.createElement("button");
			const after = document.createElement("button");
			const host = document.createElement("div");
			const shadowRoot = host.attachShadow({ mode: "open" });
			const anchor = document.createElement("button");
			anchor.tabIndex = -1;
			if (type === "slot") {
				shadowRoot.appendChild(document.createElement("slot"));
				host.appendChild(anchor);
			} else {
				shadowRoot.appendChild(anchor);
			}
			document.body.append(before, host, after);

			expect(getTabbableNearElement(anchor, -1)).toBe(before);
			expect(getTabbableNearElement(anchor, 1)).toBe(after);
			expect(tabbable(document.body)).toEqual([before, after]);
			expect(anchor.tabIndex).toBe(-1);
		},
	);

	it("finds adjacent controls around a disabled anchor", () => {
		const before = document.createElement("button");
		const anchor = document.createElement("button");
		const after = document.createElement("button");
		anchor.disabled = true;
		document.body.append(before, anchor, after);

		expect(getTabbableNearElement(anchor, -1)).toBe(before);
		expect(getTabbableNearElement(anchor, 1)).toBe(after);
	});

	it("does not choose a destination when the anchor is absent from the composed tree", () => {
		document.body.appendChild(document.createElement("button"));
		const detachedAnchor = document.createElement("button");

		expect(getTabbableNearElement(detachedAnchor, -1)).toBe(null);
		expect(getTabbableNearElement(detachedAnchor, 1)).toBe(null);
	});

	it.each([
		[false, 1],
		[false, -1],
		[true, 1],
		[true, -1],
	] as const)(
		"does not let a disabled radio anchor suppress its peer when checked=%s and direction=%s",
		(checked, direction) => {
			const anchor = document.createElement("input");
			const peer = document.createElement("input");
			const other = document.createElement("button");
			anchor.type = "radio";
			peer.type = "radio";
			anchor.name = "group";
			peer.name = "group";
			anchor.disabled = true;
			anchor.checked = checked;
			document.body.append(...(direction === 1 ? [anchor, peer, other] : [other, peer, anchor]));

			expect(tabbable(document.body)).toEqual(direction === 1 ? [peer, other] : [other, peer]);
			expect(getTabbableNearElement(anchor, direction)).toBe(peer);
			expect(getTabbableNearElement(anchor, direction === 1 ? -1 : 1)).toBe(other);
		},
	);
});

describe("isInteractiveElement", () => {
	it("finds interactive elements and their descendants without a boundary", () => {
		const button = document.createElement("button");
		const span = document.createElement("span");
		button.appendChild(span);

		expect(isInteractiveElement(button)).toBe(true);
		expect(isInteractiveElement(span)).toBe(true);
		expect(isInteractiveElement(document.createElement("div"))).toBe(false);
	});

	it("ignores interactive ancestors outside the boundary", () => {
		const outer = document.createElement("div");
		outer.tabIndex = 0;
		const boundary = document.createElement("div");
		const nonInteractiveChild = document.createElement("span");
		const innerButton = document.createElement("button");
		const innerButtonIcon = document.createElement("span");
		innerButton.appendChild(innerButtonIcon);
		boundary.append(nonInteractiveChild, innerButton);
		outer.appendChild(boundary);

		expect(isInteractiveElement(nonInteractiveChild)).toBe(true);
		expect(isInteractiveElement(nonInteractiveChild, boundary)).toBe(false);
		expect(isInteractiveElement(innerButton, boundary)).toBe(true);
		expect(isInteractiveElement(innerButtonIcon, boundary)).toBe(true);
		expect(isInteractiveElement(outer, boundary)).toBe(false);
	});

	it("ignores an interactive boundary itself", () => {
		const boundary = document.createElement("div");
		boundary.tabIndex = 0;
		const nonInteractiveChild = document.createElement("span");
		boundary.appendChild(nonInteractiveChild);

		expect(isInteractiveElement(nonInteractiveChild)).toBe(true);
		expect(isInteractiveElement(nonInteractiveChild, boundary)).toBe(false);
		expect(isInteractiveElement(boundary, boundary)).toBe(false);
	});
});
