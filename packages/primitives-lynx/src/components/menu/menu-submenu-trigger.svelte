<!--
  @component
  A menu item that opens a submenu. Renders a `<view>` element.
-->
<script lang="ts">
	import {
		createChangeEventDetails,
		makeEventPreventable,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import {
		type MenuRootView,
		MenuSubmenuTriggerStore,
		type MenuTriggerData,
	} from "@sohedra/primitives-core/menu";
	import type { LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

	import type { PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import {
		isPhone,
		lynxPlatform,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { popupTriggerStateMapping, usePopupTrigger } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import { menuFilterSubmenuKeyDown, useMenuFilterSubmenuKeys } from "./menu-filter-submenu.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuSubmenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		disabled: disabledProp = false,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: MenuSubmenuTriggerProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	// The submenu this trigger opens; its parent is the menu whose list the trigger is in.
	const submenu = MenuRootContext.getOr(null);
	if (submenu?.parent.type !== "menu") {
		throw new Error("Sohedra: <Menu.SubmenuTrigger> must be placed within <Menu.SubmenuRoot>.");
	}
	const parentMenu = submenu.parent.store;
	const store = new MenuSubmenuTriggerStore<LynxTypes>(
		() => ({
			disabled: disabledProp,
			openOnHover: false,
			get matched() {
				return item.isMatched;
			},
		}),
		{
			submenu,
			parent: parentMenu,
			contextMenu: null,
			changeEvent: lynxPlatform.events.none,
		},
	);
	store.connect();
	const disabled = $derived(store.disabled);
	const treeLocation = {
		tree: PopupTreeContext.getOr(null),
		parentNodeId: PopupNodeContext.getOr(null),
	};

	// 3. Shared behaviours
	// An item of the parent menu's list.
	const item = useMenuItemWiring(parentMenu, store.item, () => ({
		label,
		isRetained: submenu.popup.mounted,
	}));
	const trigger = usePopupTrigger<MenuRootView<LynxTypes>, MenuTriggerData<unknown, LynxTypes>>(
		submenu,
		() => ({
			handle: undefined,
			id,
			get data() {
				return {
					payload: undefined,
					disabled,
					openOnHover: false,
					delay: 0,
					closeDelay: 0,
					treeLocation,
					menubar: null,
				};
			},
		}),
		{ part: "Menu.SubmenuTrigger" },
	);

	// 4. Own wiring
	function ontap(event: PressEvent) {
		trigger.press(event, (element) => {
			const next = store.pressOpens(element);
			if (next === null) return;
			submenu!.popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, element), {
				eventType: "click",
				keyboardClick: event.type === "keydown",
			});
		});
	}
	/** A key that opens the submenu, or types in it; any other is the parent menu's. */
	function onkeydown(event: LynxKeyEvent) {
		if (disabled || !ref) return;
		if (submenu!.filter) {
			if (menuFilterSubmenuKeyDown(submenu!, ref, event)) {
				makeEventPreventable(event).preventSohedraHandler();
			}
			return;
		}
		// Typing with the submenu open looks for one of its items.
		const isTyped = submenu!.popup.open && typeaheadKeyDown(submenu!, event);
		const isOpening = listTriggerKeyDown(submenu!, ref, event);
		if (isTyped || isOpening) makeEventPreventable(event).preventSohedraHandler();
	}
	/** The mouse on the trigger moves the focus here: a submenu that searches keeps it in its field. */
	function onfocus(event: LynxEvent) {
		submenu!.listNavigation.triggerFocus(event);
		const input = submenu!.filter?.inputElement;
		if (submenu!.popup.open && input) {
			lynxPlatform.focus.focus(input);
		}
	}
	const own = mergePropsN([
		item.props,
		useMenuFilterSubmenuKeys(onkeydown),
		trigger.props,
		// A phone sends the page no key, and focuses no view.
		isPhone() ? {} : { onkeydown, onfocus, onblur: store.blurred },
		{ ontap },
	]);
</script>

{#if item.isVisible}
	<Part
		bind:ref
		state={store.state}
		attrs={popupTriggerStateMapping}
		accessibility-label={label}
		{...own}
		{id}
		user={rest}
		after={item.after}
	/>
{/if}
