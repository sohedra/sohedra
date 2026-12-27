<!--
  @component
  A box that opens the menu when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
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
		type MenuTriggerData,
		MenuTriggerStore,
	} from "@sohedra/primitives-core/menu";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFocusOpen } from "../../foundation/focus/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
	import { MenubarContext, MenubarKeyRelayContext } from "../menubar/menubar-context.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		handle,
		payload,
		openOnHover = false,
		delay = MENU_OPEN_DELAY,
		closeDelay = 0,
		disabled = false,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: MenuTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = MenuRootContext.getOr(null);
	const menubar = MenubarContext.getOr(null);
	const menubarKeyRelay = MenubarKeyRelayContext.getOr(null) ?? undefined;
	// Where the trigger renders in the popup tree: an open menu's node follows it there.
	const treeLocation = {
		tree: PopupTreeContext.getOr(null),
		parentNodeId: PopupNodeContext.getOr(null),
	};

	// 3. Shared behaviours
	// The trigger's menu is read from its handle before the menu's facts can be.
	const store = new MenuTriggerStore<OpenTUITypes>(() => ({ id, disabled, openOnHover, delay }), {
		menu: () => menu,
		menubar,
	});
	const isDisabled = $derived(store.disabled);
	const hoverOpens = $derived(store.hoverOpens);
	const trigger = usePopupTrigger<
		MenuRootView<OpenTUITypes>,
		MenuTriggerData<unknown, OpenTUITypes>
	>(
		root,
		() => ({
			handle,
			id,
			get disabled(): boolean {
				return isDisabled;
			},
			get data(): MenuTriggerData<unknown, OpenTUITypes> {
				return {
					payload,
					disabled: isDisabled,
					openOnHover: hoverOpens,
					delay,
					closeDelay,
					treeLocation,
					menubar,
					keyRelay: menubarKeyRelay,
				};
			},
			get hover() {
				// With another menu of the menubar open, the mouse has to move to open this one: OpenTUI also
				// tells of a mouse at rest, which would take the menu back from the keys.
				const isOther = menubar?.hasSubmenuOpen === true && !mountedByThis;
				return { openOnHover: hoverOpens && !isOther, delay: store.restMs, closeDelay };
			},
		}),
		{ part: "Menu.Trigger" },
	);
	const menu: MenuRootView<OpenTUITypes> = $derived(trigger.store);
	const mountedByThis = $derived(store.mountedByThis);
	const button = useButton(() => ({
		disabled: isDisabled,
		composite: menubar !== null ? true : undefined,
	}));
	// Moving between a menubar's triggers while one of its menus is open.
	const focusOpen = useFocusOpen(() => ({
		popup: menu.popup,
		enabled: store.focusOpens,
		delay: 0,
		triggerElement: trigger.element,
	}));
	// In a menubar, the trigger is an item of the menubar's roving tab stop.
	const { rovingEntry } = store;
	const rovingItem =
		menubar && rovingEntry
			? useRovingFocusItem({ roving: menubar.roving, entry: rovingEntry }, () => ({
					disabled: isDisabled,
					label: undefined,
				}))
			: null;

	// 4. Own wiring
	const { events } = usePlatform();
	function onKeyDown(event: KeyEvent) {
		const { element } = trigger;
		if (isDisabled || !element) return;
		// A Space typed while typing a name presses nothing.
		if (mountedByThis && typeaheadKeyDown(menu, event)) {
			makeEventPreventable(event).preventSohedraHandler();
		}
		listTriggerKeyDown(menu, element, event);
	}
	function onPress(event: PressEvent) {
		trigger.press(event, (element) => {
			const next = store.pressOpen(element);
			if (next === null) return;
			menu.popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, element), {
				eventType: "click",
				keyboardClick: "name" in event,
			});
		});
	}
	const own = mergePropsN([
		rovingItem ? { ...rovingItem.props, ...attachmentProps(rovingItem.attach) } : undefined,
		focusOpen.props,
		trigger.props,
		{
			onKeyDown,
			onFocus: () => menu.listNavigation.triggerFocus(events.none()),
			// A press highlights no item as it opens the menu, unlike a key.
			onMouseDown: () => menu.listNavigation.triggerPointer(false),
			onMouseMove(event: MouseEvent) {
				if (mountedByThis) menu.pointerMoved(false);
				const { element } = trigger;
				if (!element || !store.hoverFocuses()) return;
				// In a menubar with a menu open, the mouse over another trigger opens its menu. The focus alone
				// opens it only after a key.
				element.focus();
				if (menu.popup.open) return;
				menu.popup.setOpen(true, createChangeEventDetails(REASONS.triggerFocus, event, element));
			},
		},
	]);
</script>

<Part bind:ref state={store.state} {...own} {id} {onPress} user={rest} after={button.after} />
