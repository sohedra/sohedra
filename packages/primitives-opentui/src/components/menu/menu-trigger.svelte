<!--
  @component
  A box that opens the menu when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import type { KeyEvent } from "@opentui/core";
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
	import {
		mergePropsN,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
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
	// Where the trigger renders in the popup tree: an open menu's node follows it there.
	const treeLocation = {
		tree: PopupTreeContext.getOr(null),
		parentNodeId: PopupNodeContext.getOr(null),
	};

	// 3. Shared behaviours
	// The trigger's menu is read from its handle before the menu's facts can be.
	const store = new MenuTriggerStore<OpenTUITypes>(() => ({ id, disabled, openOnHover, delay }), {
		menu: () => menu,
		menubar: null,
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
				};
			},
			get hover() {
				return { openOnHover: hoverOpens, delay: store.restMs, closeDelay };
			},
		}),
		{ part: "Menu.Trigger" },
	);
	const menu: MenuRootView<OpenTUITypes> = $derived(trigger.store);
	const mountedByThis = $derived(store.mountedByThis);
	const button = useButton(() => ({ disabled: isDisabled }));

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
		trigger.props,
		{
			onKeyDown,
			onFocus: () => menu.listNavigation.triggerFocus(events.none()),
			// A press highlights no item as it opens the menu, unlike a key.
			onMouseDown: () => menu.listNavigation.triggerPointer(false),
			onMouseMove() {
				if (mountedByThis) menu.pointerMoved(false);
			},
		},
	]);
</script>

<Part bind:ref state={store.state} {...own} {id} {onPress} user={rest} after={button.after} />
