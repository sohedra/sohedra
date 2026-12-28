<!--
  @component
  A view that opens the menu when pressed. Renders a `<view>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		createChangeEventDetails,
		makeEventPreventable,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import {
		type MenuRootView,
		type MenuTriggerData,
		MenuTriggerStore,
	} from "@sohedra/primitives-core/menu";
	import type { LynxElement, LynxEvent, LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { filterTriggerKeyDown } from "../../foundation/filter/index.js";
	import {
		attachmentProps,
		isPhone,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import {
		isTriggerPress,
		listTriggerKeyDown,
		useListTriggerPress,
	} from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import {
		pressedPopupTriggerStateMapping,
		usePopupTrigger,
	} from "../../foundation/popup/index.js";
	import { MenuRootContext } from "./menu-context.js";
	import { menuFilterArrow } from "./menu-filter.js";
	import type { MenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		handle,
		payload,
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
	const store = new MenuTriggerStore<LynxTypes>(
		() => ({ id, disabled, openOnHover: false, delay: 0 }),
		{ menu: () => menu, menubar: null },
	);
	const isDisabled = $derived(store.disabled);
	const trigger = usePopupTrigger<MenuRootView<LynxTypes>, MenuTriggerData<unknown, LynxTypes>>(
		root,
		() => ({
			handle,
			id,
			get data(): MenuTriggerData<unknown, LynxTypes> {
				return {
					payload,
					disabled: isDisabled,
					openOnHover: false,
					delay: 0,
					closeDelay: 0,
					treeLocation,
				};
			},
		}),
		{ part: "Menu.Trigger" },
	);
	const menu: MenuRootView<LynxTypes> = $derived(trigger.store);
	const mountedByThis = $derived(store.mountedByThis);
	const button = useButton(() => ({ disabled: isDisabled }));
	let element: LynxElement | null = null;
	// A mouse's press opens the menu, or closes it, as the button goes down.
	const press = useListTriggerPress({
		get popup() {
			return menu.popup;
		},
		get triggerElement() {
			return element;
		},
		pressOpen() {
			const next = store.pressOpen(element);
			if (next !== null) {
				// What the last press allowed is over: one that only moves the open menu here presses no item.
				menu.pressGesture.reset();
				store.pressBegan();
			}
			return next;
		},
		releasePress: (event) =>
			store.released(
				{ insideTriggerOrPopup: false, withinTriggerBounds: false, rootOwnerId: null },
				event,
			),
	});

	// 4. Own wiring
	const attachment = attachmentProps((node) => {
		element = node;
		return () => (element = null);
	});
	function onkeydown(event: LynxKeyEvent) {
		if (isDisabled || !element) return;
		if (mountedByThis) {
			const { filter, popup } = menu;
			const onArrow = () => menuFilterArrow(menu, event);
			if (filterTriggerKeyDown({ filter, popup, onArrow }, event)) return;
			// A Space typed while typing a name presses nothing, but opens a closed menu.
			if (typeaheadKeyDown(menu, event) && popup.open) {
				makeEventPreventable(event).preventSohedraHandler();
			}
		}
		listTriggerKeyDown(menu, element, event);
	}
	function ontap(event: PressEvent) {
		// A mouse opened or closed it as its button went down.
		if (event.type !== "keydown" && isTriggerPress(menu.popup)) return;
		trigger.press(event, (element) => {
			const next = store.pressOpen(element);
			if (next === null) return;
			menu.popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, element), {
				eventType: "click",
				keyboardClick: event.type === "keydown",
			});
		});
	}
	const onfocus = (event: LynxEvent) => menu.listNavigation.triggerFocus(event);
	// A phone sends the page no key, and focuses no view.
	const keys = isPhone() ? {} : { onkeydown, onfocus };
	const own = mergePropsN([trigger.props, press, keys, attachment]);
</script>

<Part
	bind:ref
	state={store.state}
	attrs={pressedPopupTriggerStateMapping}
	{...own}
	{id}
	{ontap}
	user={rest}
	after={button.after}
/>
