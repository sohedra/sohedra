// MenuSubmenuTriggerStore: its item in the parent, whether it is disabled and opens on hover, its
// tab stop and state, what a press asks of its submenu, what entering and leaving it do, and the
// close once the parent's query drops it.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { MenuSubmenuTriggerStore } from "../../../src/components/menu/index.js";
import { type InteractionEventType, REASONS } from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createMenu, createOrderedMenu } from "../../kit/kit-menu.svelte.js";
import { element, event } from "../../kit/kit-stand-ins.js";

function setup() {
	const parent = createOrderedMenu({ defaultOpen: true });
	const facts = $state({
		open: false,
		openEventType: undefined as InteractionEventType | undefined,
		disabled: false,
		hoverEnabled: true,
	});
	// Raw: the trigger element is compared by identity.
	let active: Element | null = $state.raw(null);
	const submenu = {
		popup: {
			get open() {
				return facts.open;
			},
			get activeTriggerElement() {
				return active;
			},
			get openEventType() {
				return facts.openEventType;
			},
			setOpen: () => true,
		},
		get disabled() {
			return facts.disabled;
		},
		get hoverEnabled() {
			return facts.hoverEnabled;
		},
	};
	const setActive = (el: Element | null) => (active = el);
	const props = $state({ disabled: false, openOnHover: true, matched: true });
	const store = new MenuSubmenuTriggerStore(() => props, {
		submenu,
		parent: parent.store,
		contextMenu: null,
		changeEvent: () => event("none"),
	});
	const trigger = parent.register(store.item.entry, "trigger");
	return { parent, submenu: facts, setActive, props, store, trigger };
}

describe("MenuSubmenuTriggerStore", () => {
	it("is disabled by its own prop, its submenu's or its parent's", () => {
		const { submenu, props, store } = setup();
		expect(store.disabled).toBe(false);
		props.disabled = true;
		expect(store.disabled).toBe(true);
		props.disabled = false;
		submenu.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.state).toEqual({ disabled: true, highlighted: false, open: false });
	});

	it("opens on hover while its submenu hovers, unless disabled or told not to", () => {
		const { submenu, props, store } = setup();
		expect(store.hoverOpens).toBe(true);
		submenu.hoverEnabled = false;
		expect(store.hoverOpens).toBe(false);
		submenu.hoverEnabled = true;
		props.openOnHover = false;
		expect(store.hoverOpens).toBe(false);
		props.openOnHover = true;
		props.disabled = true;
		expect(store.hoverOpens).toBe(false);
	});

	it("is the parent's tab stop while highlighted or while its submenu is open", () => {
		const { parent, submenu, store } = setup();
		expect(store.tabIndex).toBe(-1);
		parent.store.highlight(0);
		flushSync();
		expect(store.tabIndex).toBe(0);
		parent.store.highlight(null);
		submenu.open = true;
		expect(store.tabIndex).toBe(0);
		expect(store.state.open).toBe(true);
	});

	it("opens a closed submenu on a press, and closes the one it opened by a press", () => {
		const { submenu, setActive, props, store, trigger } = setup();
		expect(store.pressOpens(trigger)).toBe(true);
		submenu.open = true;
		setActive(element("other"));
		expect(store.pressOpens(trigger)).toBe(true);
		setActive(trigger);
		expect(store.pressOpens(trigger)).toBe(false);
		submenu.openEventType = "click";
		expect(store.pressOpens(trigger)).toBe(false);
		// A hover-opened submenu stays open on the press that follows.
		submenu.openEventType = "mousemove";
		expect(store.pressOpens(trigger)).toBe(true);
		props.openOnHover = false;
		expect(store.pressOpens(trigger)).toBe(false);
	});

	it("changes nothing on a press while disabled", () => {
		const { submenu, setActive, props, store, trigger } = setup();
		props.disabled = true;
		expect(store.pressOpens(trigger)).toBe(null);
		submenu.open = true;
		setActive(trigger);
		expect(store.pressOpens(trigger)).toBe(null);
	});

	it("takes the parent's highlight on entry with hover highlighting, and gives it up on blur", () => {
		const { parent, store, trigger } = setup();
		const hovered = vi.spyOn(parent.store, "itemHovered");
		store.entered(trigger, event("mouseenter"));
		flushSync();
		expect(hovered).toHaveBeenCalledExactlyOnceWith(trigger);
		expect(store.item.highlighted).toBe(true);
		store.blurred();
		flushSync();
		expect(parent.store.activeIndex).toBeNull();
		// Not highlighted: a blur leaves the parent's highlight alone.
		parent.store.highlight(0);
		parent.props.highlightItemOnHover = false;
		flushSync();
		store.entered(trigger, event("mouseenter"));
		expect(hovered).toHaveBeenCalledOnce();
	});

	it("leaves another item's highlight on blur", () => {
		const { parent, store } = setup();
		const other = parent.register(
			new MenuSubmenuTriggerStore(() => ({ disabled: false, openOnHover: true, matched: true }), {
				submenu: {
					popup: {
						open: false,
						activeTriggerElement: null,
						openEventType: undefined,
						setOpen: () => true,
					},
					disabled: false,
					hoverEnabled: true,
				},
				parent: parent.store,
				contextMenu: null,
				changeEvent: () => event("none"),
			}).item.entry,
			"other",
		);
		void other;
		parent.store.highlight(1);
		flushSync();
		store.blurred();
		expect(parent.store.activeIndex).toBe(1);
	});
});

describe("a submenu trigger the parent's query filters", () => {
	/** An open submenu, its trigger connected as Menu.SubmenuTrigger connects it. */
	function setup(cancelsClose: boolean) {
		const parent = createMenu({ defaultOpen: true });
		const onOpenChange = vi.fn((open: boolean, details: { cancel(): void }) => {
			if (!open && cancelsClose) {
				details.cancel();
			}
		});
		const submenu = createMenu(
			{ defaultOpen: true, onOpenChange },
			{ parent: { type: "menu", store: parent.store }, parentNodeId: "parent" },
		);
		const props = $state({ disabled: false, openOnHover: false, matched: true });
		const store = new MenuSubmenuTriggerStore(() => props, {
			submenu: submenu.store,
			parent: parent.store,
			contextMenu: null,
			changeEvent: () => event("none"),
		});
		root(() => store.connect());
		flushSync();
		return { submenu: submenu.store, props, onOpenChange };
	}

	it("closes the submenu when the query filters out its trigger", () => {
		const { submenu, props, onOpenChange } = setup(false);
		expect(submenu.popup.open).toBe(true);

		props.matched = false;
		flushSync();

		expect(submenu.popup.open).toBe(false);
		expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
			false,
			expect.objectContaining({ reason: REASONS.none }),
		);
	});

	it("leaves the submenu open when its filter close is canceled, and asks once", () => {
		const { submenu, props, onOpenChange } = setup(true);

		props.matched = false;
		flushSync();
		props.disabled = true;
		flushSync();

		expect(submenu.popup.open).toBe(true);
		expect(onOpenChange).toHaveBeenCalledOnce();
	});
});
