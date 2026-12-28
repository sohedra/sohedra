<!--
  @component
  A menu item that opens a submenu. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import {
		MENU_OPEN_DELAY,
		type MenuRootView,
		MenuSubmenuTriggerStore,
		type MenuTriggerData,
	} from "@sohedra/primitives-core/menu";
	import { useRenderer } from "@sohedra/svelte-opentui";

	import type { PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import {
		isDragged,
		mergePropsN,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import { menuFilterSubmenuKeyDown, useMenuFilterSubmenuKeys } from "./menu-filter-submenu.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuSubmenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		openOnHover = true,
		delay = MENU_OPEN_DELAY,
		closeDelay = 0,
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
	const { events } = usePlatform();
	const renderer = useRenderer();
	const store = new MenuSubmenuTriggerStore<OpenTUITypes>(
		() => ({
			disabled: disabledProp,
			openOnHover,
			get matched() {
				return item.isMatched;
			},
		}),
		{
			submenu,
			parent: parentMenu,
			contextMenu: null,
			changeEvent: events.none,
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
	const hoverOpens = $derived(store.hoverOpens);
	const trigger = usePopupTrigger<
		MenuRootView<OpenTUITypes>,
		MenuTriggerData<unknown, OpenTUITypes>
	>(
		submenu,
		() => ({
			handle: undefined,
			id,
			get disabled() {
				return disabled;
			},
			get data() {
				return {
					payload: undefined,
					disabled,
					openOnHover: hoverOpens,
					delay,
					closeDelay,
					treeLocation,
					menubar: null,
				};
			},
			get hover() {
				return {
					openOnHover: hoverOpens,
					delay,
					closeDelay,
					// While the mouse rests on the parent's items, it waits before opening.
					shouldOpen: delay > 0 ? () => parentMenu.allowMouseEnter : undefined,
				};
			},
		}),
		{ part: "Menu.SubmenuTrigger" },
	);

	// 4. Own wiring
	function onPress(event: PressEvent) {
		trigger.press(event, (element) => {
			const next = store.pressOpens(element);
			if (next === null) return;
			submenu!.popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, element), {
				eventType: "click",
				keyboardClick: "name" in event,
			});
			// Into the field of one that hover opened; one that opens now takes focus itself.
			if (next) submenu!.filter?.inputElement?.focus();
		});
	}
	/** A key that opens the submenu, or types in it; any other is the parent menu's. */
	function onKeyDown(event: KeyEvent) {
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
	// On its way to a submenu that hover opened, the mouse opens and highlights nothing it crosses.
	$effect(() => submenu.popup.setPointerBlock(true));
	const hovered = trigger.props.onMouseMove as (event: MouseEvent) => void;
	function onMouseMove() {
		// Before its hover asks: the mouse is on the parent's popup, which hears of it last.
		parentMenu.pointerMoved(true);
		submenu!.pointerMoved(false);
	}
	const own = mergePropsN([
		item.props,
		useMenuFilterSubmenuKeys(onKeyDown),
		trigger.props,
		{
			onKeyDown,
			onPress,
			onMouseMove,
			// All it hears of a press that began on the menu's trigger and is dragged onto it.
			onMouseOver(event: MouseEvent) {
				if (!isDragged(renderer, event)) return;
				onMouseMove();
				hovered(event);
			},
			// Focus that goes into the submenu leaves no highlight here.
			onBlur: store.blurred,
		},
	]);
</script>

{#if item.isVisible}
	<Part bind:ref state={store.state} {...own} {id} user={rest} after={item.after} />
{/if}
