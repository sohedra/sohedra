<!--
  @component
  A menu item that opens a submenu. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, REASONS, sohedraId, warn } from "@sohedra/primitives-core/foundation/kernel";
	import {
		MENU_OPEN_DELAY,
		type MenuRootView,
		MenuSubmenuTriggerStore,
		type MenuTriggerData,
	} from "@sohedra/primitives-core/menu";
	import { DEV } from "esm-env";
	import { on } from "svelte/events";

	import { useTypeahead } from "../../foundation/collection/index.js";
	import {
		createChangeEventDetails,
		getInteractionEventType,
		isHTMLElement,
		isVirtualPointerEvent,
		mergePropsN,
		Part,
		type Props,
		userAgent,
		webPlatform,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useListNavigationTrigger } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { popupTriggerStateMapping, usePopupTrigger } from "../../foundation/popup/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuFilterSubmenuContext, MenuRootContext } from "./menu-context.js";
	import { useMenuFilterSubmenuTrigger } from "./menu-filter-submenu.svelte.js";
	import { useMenuItemWiring } from "./menu-item-wiring.svelte.js";
	import type { MenuSubmenuTriggerProps } from "./menu-types.js";

	// 1. Props
	let {
		label,
		nativeButton = false,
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
	const store = new MenuSubmenuTriggerStore<WebTypes>(
		() => ({
			disabled: disabledProp,
			openOnHover,
			get matched() {
				return item.matched;
			},
		}),
		{
			submenu,
			parent: parentMenu,
			contextMenu: ContextMenuRootContext.getOr(null),
			changeEvent: webPlatform.events.none,
		},
	);
	const disabled = $derived(store.disabled);
	const treeLocation = {
		tree: PopupTreeContext.getOr(null),
		parentNodeId: PopupNodeContext.getOr(null),
	};

	// A filterable submenu's keys on its trigger.
	const filterSubmenu = MenuFilterSubmenuContext.getOr(null);

	// 3. Shared behaviours
	// An item of the parent menu's list, which a release never activates. A filterable parent
	// keeps it while its submenu is mounted.
	const item = useMenuItemWiring(
		parentMenu,
		store.item,
		() => ({ label, nativeButton, element: ref, id }),
		{ uid, retained: () => submenu!.popup.mounted },
	);
	const filterTrigger = useMenuFilterSubmenuTrigger(submenu, parentMenu);
	store.connect();
	const hoverOpens = $derived(store.hoverOpens);
	const trigger = usePopupTrigger<MenuRootView<WebTypes>, MenuTriggerData<unknown, WebTypes>>(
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
					// The submenu's hover: its delay runs from the pointer entering too, a first move over
					// it enters, and a `mouseout` drops a pending open.
					delayFromEnter: true,
					enterOnMove: true,
					cancelOnMouseOut: true,
					// While the pointer rests on the parent's items, it waits before opening.
					shouldOpen: delay > 0 ? () => parentMenu.allowMouseEnter : undefined,
				};
			},
		}),
		{ part: "Menu.SubmenuTrigger" },
	);
	// The submenu's interactions on its trigger, which always owns it: its list's keys and typing.
	const navigation = useListNavigationTrigger(submenu);
	const typeahead = useTypeahead(submenu);

	// 4. Own wiring
	if (DEV) {
		// A trigger disabled on its rendered element, not through `disabled`, still opens.
		$effect(() => {
			const element = ref;
			const disabledElement =
				element?.hasAttribute("disabled") || element?.getAttribute("aria-disabled") === "true";
			if (disabledElement && !disabled) {
				warn(
					"A disabled element was detected on <Menu.SubmenuTrigger>. To properly disable the trigger, use the `disabled` prop on the component instead of setting it on the rendered element.",
				);
			}
		});
	}
	// As the pointer travels to a hover-opened submenu, only it and its trigger take pointer input
	// in the parent menu.
	$effect(() => {
		submenu!.popup.setPointerBlock(true);
	});
	// Bookkeeping nothing renders: the press's pointer type, and its pending open.
	let pressType: string | undefined;
	let cancelPressFrame: (() => void) | null = null;
	// Whether a press opens the submenu or closes it.
	const nextOpen = (target: HTMLElement) => store.pressOpens(target);
	function setOpenFromPress(next: boolean | null, event: MouseEvent, target: HTMLElement): void {
		if (next === null) {
			return;
		}
		submenu!.popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, target), {
			// Only a click reports the keyboard (Enter and Space dispatch one): a press opening on
			// `mousedown` is a pointer's, a screen reader's included.
			keyboardClick: event.type === "click" && event.detail === 0,
			eventType: getInteractionEventType(event),
		});
	}
	const isMouseLike = (type: string | undefined) => type === "mouse" || type === "pen";
	const clickProps: Props = {
		onpointerdown(event: PointerEvent) {
			pressType =
				isMouseLike(event.pointerType) && isVirtualPointerEvent(event)
					? "virtual"
					: event.pointerType;
		},
		onmousedown(event: MouseEvent) {
			if (event.button !== 0 || (isMouseLike(pressType) && openOnHover)) {
				return;
			}
			const target = event.currentTarget as HTMLElement;
			const next = nextOpen(target);
			if (pressType === "virtual") {
				setOpenFromPress(next, event, target);
				return;
			}
			cancelPressFrame?.();
			cancelPressFrame = webScheduler.frame(() => {
				cancelPressFrame = null;
				setOpenFromPress(next, event, target);
			});
		},
		onclick(event: MouseEvent) {
			if (pressType) {
				pressType = undefined;
				return;
			}
			const target = event.currentTarget as HTMLElement;
			setOpenFromPress(nextOpen(target), event, target);
		},
		onkeydown() {
			pressType = undefined;
		},
	};
	// Cancels the press's pending frame when the trigger goes.
	$effect(() => () => cancelPressFrame?.());
	// Focus coming back through the submenu's guard closes the submenu (a screen reader moves past
	// the trigger); focus from a submenu item leaves it open. The guard's focusout is heard in the
	// Positioner: from a shadow root, the trigger's focus names the host instead of the guard.
	let returnedThroughGuard = false;
	$effect(() => {
		const popup = submenu!.popup;
		const positioner = popup.positionerElement;
		if (!popup.open || !isHTMLElement(positioner)) {
			return;
		}
		const off = on(
			positioner,
			"focusout",
			(event) => {
				if (event.target === popup.guards?.guardBeforeContent) {
					returnedThroughGuard = event.relatedTarget === ref;
				}
			},
			{ capture: true },
		);
		return () => {
			returnedThroughGuard = false;
			off();
		};
	});
	const focusProps: Props = {
		onfocus(event: FocusEvent) {
			if (submenu!.popup.open && returnedThroughGuard) {
				returnedThroughGuard = false;
				submenu!.popup.setOpen(false, createChangeEventDetails(REASONS.focusOut, event));
			}
		},
		// Focus leaving the highlighted trigger (into its submenu) leaves one item highlighted.
		onblur: store.blurred,
	};
	// Under VoiceOver, a keyboard-opened submenu drops the trigger's expanded state: VoiceOver
	// announces that change instead of the submenu item focus moves to.
	const omitExpanded = $derived(
		submenu.popup.open && submenu.keyboardOpen && userAgent.screenReader.voiceOver,
	);
	// Several sources handle the same events, so they are merged here, in order; `Part` merges
	// the user's props over them.
	const own = $derived(
		mergePropsN([
			// Entering the trigger highlights it in the parent, before its hover may open the submenu.
			// The highlight moves focus here before any `mousemove` reports the hover, so the parent's
			// other submenus close first, as on that report, and not as focus leaving them.
			{
				onmouseenter: (event: MouseEvent) =>
					store.entered(event.currentTarget as HTMLElement, event),
			},
			disabled ? {} : clickProps,
			trigger.props,
			// The pointer is over the parent's popup: its hover may open the submenu, before the
			// move bubbles there. The trigger's hover checks it as it arms the rest timer.
			{ onmousemove: () => parentMenu.pointerMoved(true) },
			typeahead.props,
			navigation.props,
			// A filterable submenu enters, leaves and moves along the parent with both menus' keys.
			filterSubmenu ? { onkeydown: filterSubmenu.triggerKeyDown } : undefined,
			{ onmousemove: () => submenu!.pointerMoved(false) },
			item.props,
			{
				"aria-haspopup": "menu",
				"aria-expanded": omitExpanded ? undefined : submenu.popup.open,
				"aria-controls": submenu.triggerPopupId(id),
				tabindex: store.tabIndex,
			},
			focusProps,
			filterTrigger ?? undefined,
		]),
	);
</script>

{#if item.visible}
	<Part
		tag="div"
		bind:ref
		state={store.state}
		attrs={popupTriggerStateMapping}
		{...own}
		{id}
		user={rest}
		after={item.after}
	/>
{/if}
