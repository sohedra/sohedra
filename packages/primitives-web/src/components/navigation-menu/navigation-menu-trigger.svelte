<!--
  @component
  Opens the navigation menu popup when hovered or clicked, revealing the associated content.
  Renders a `<button>` element.
-->
<script lang="ts">
	import { CollectionItem } from "@sohedra/primitives-core/foundation/collection";
	import type { CompositeItemMetadata } from "@sohedra/primitives-core/foundation/composite";
	import { REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		type ActivationEventType,
		type ActivationRects,
		NavigationMenuTriggerStore,
	} from "@sohedra/primitives-core/navigation-menu";
	import { flushSync, untrack } from "svelte";
	import type {
		FocusEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusItem } from "../../foundation/composite/index.js";
	import { blockPointerEventsOutside, useHoverTrigger } from "../../foundation/hover/index.js";
	import {
		attachRef,
		createChangeEventDetails,
		DirectionContext,
		getPointerType,
		mergePropsN,
		ownerDocument,
		Part,
		stopEvent,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { pressedPopupTriggerStateMapping } from "../../foundation/popup/index.js";
	import { ownerVisuallyHidden } from "../../foundation/portal/index.js";
	import { NAVIGATION_MENU_TRIGGER_ATTRIBUTE } from "./navigation-menu-attributes.js";
	import {
		NavigationMenuDismissContext,
		NavigationMenuGuardsContext,
		NavigationMenuItemContext,
		NavigationMenuRootContext,
		NavigationMenuSizeResetContext,
	} from "./navigation-menu-context.js";
	import { useTriggerGuards } from "./navigation-menu-guards.js";
	import {
		isOutsideMenuEvent,
		placementBetween,
		pointerBlockScope,
	} from "./navigation-menu-outside.js";
	import { useNavigationMenuSizing } from "./navigation-menu-sizing.svelte.js";
	import type { NavigationMenuTriggerProps } from "./navigation-menu-types.js";

	// 1. Props
	let {
		nativeButton = true,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: NavigationMenuTriggerProps = $props();

	const uid = $props.id();
	// The trigger's registration id: not rendered.
	const id = sohedraId(uid);

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Trigger");
	const item = NavigationMenuItemContext.get("NavigationMenu.Trigger");
	const roving = CompositeRootContext.get("NavigationMenu.Trigger");
	const dismiss = NavigationMenuDismissContext.getOr(null);
	const direction = DirectionContext.current();
	let element: HTMLElement | null = $state.raw(null);
	const trigger = new NavigationMenuTriggerStore<WebTypes>(
		() => ({ itemValue: item.value, disabled, element }),
		{ root: store },
	);
	trigger.connect();
	const entry = new CollectionItem<WebTypes, CompositeItemMetadata>(() => ({ metadata: null }), {
		collection: roving.collection,
	});

	// 3. Shared behaviours
	const rovingItem = useRovingFocusItem({ roving, entry });
	const button = useButton(() => ({
		disabled,
		native: nativeButton,
		focusableWhenDisabled: true,
		composite: true,
	}));
	const hover = useHoverTrigger(() => ({
		popup: store.popup,
		enabled: trigger.hoverInteractionsEnabled,
		mouseOnly: false,
		restMs: trigger.restMs,
		delay: { close: store.popup.closeDelay },
		safePolygon: true,
		isActiveTrigger: trigger.isActiveItem,
		triggerElement: element,
		floatingElement: store.floatingElement,
		// An inline Viewport has no Positioner to tell the safe polygon its side.
		safePolygonSide: (target) => {
			const floating = store.floatingElement as Element | null;
			return store.popup.nested && !store.popup.positionerElement && floating
				? placementBetween(target, floating)
				: undefined;
		},
	}));
	const sizing = useNavigationMenuSizing(
		store,
		trigger,
		NavigationMenuSizeResetContext.get("NavigationMenu.Trigger"),
	);
	const guards = useTriggerGuards(
		store,
		NavigationMenuGuardsContext.get("NavigationMenu.Trigger"),
		() => element,
	);

	// 4. Own wiring
	function rectOf(target: Element) {
		const rect = target.getBoundingClientRect();
		return { x: rect.left, y: rect.top };
	}

	// Measured and committed synchronously, so the switch's direction and size are in place before
	// the browser paints. A pointer travelling to the popup blocks the list around it.
	function activate(event: MouseEvent | KeyboardEvent) {
		flushSync(() => {
			const currentTarget = event.currentTarget as HTMLElement;
			const previous = store.previousTrigger as Element | null;
			const rects: ActivationRects | undefined =
				store.popup.mounted && previous && element
					? { previous: rectOf(previous), next: rectOf(element) }
					: undefined;
			const valueBefore = store.value;
			const type = event.type as ActivationEventType;
			if (!trigger.activate(type, event, rects)) {
				return;
			}
			const floating = store.floatingElement as HTMLElement | null;
			if (
				type === "mouseenter" &&
				trigger.blocksPointerEvents &&
				(!store.popup.nested || !store.popup.positionerElement) &&
				floating
			) {
				const scope =
					pointerBlockScope(element, store.popup.nested, store.popup.positionerElement != null) ??
					ownerDocument(currentTarget).body;
				const apply = () => blockPointerEventsOutside(store.popup, scope, currentTarget, floating);
				if (valueBefore != null && valueBefore !== trigger.itemValue) {
					webScheduler.microtask(apply);
				} else {
					apply();
				}
			}
		});
	}

	function openEvent(event: MouseEvent | KeyboardEvent) {
		if (trigger.disabled) {
			return;
		}
		sizing.aroundActivation(event, () => activate(event));
	}

	// A press opens the menu, closes the open item, or keeps a just-hovered one open.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		// Whether the item was the open one when the press began.
		const wasActiveItem = trigger.isActiveItem;
		openEvent(event);
		if (!trigger.interactionsEnabled) {
			return;
		}
		store.popup.setOpen(
			trigger.pressOpen(wasActiveItem),
			createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget),
			{ eventType: "click" },
		);
	};

	const onpointerenter: PointerEventHandler<HTMLElement> = (event) => {
		trigger.setPointerType(getPointerType(event));
	};

	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		trigger.setPointerType(getPointerType(event));
		store.popup.hover?.clearPointerBlock();
	};

	const onmouseleave: MouseEventHandler<HTMLElement> = () => {
		if (store.value == null) {
			store.popup.hover?.clearPointerBlock();
		}
	};

	// The open key opens the item's content; a nested trigger leaves the arrows to its Content.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (!trigger.opensOnKey(event.key, direction.direction === "rtl")) {
			return;
		}
		store.setValue(trigger.itemValue, createChangeEventDetails(REASONS.listNavigation, event), {
			eventType: "keydown",
		});
		openEvent(event);
		stopEvent(event);
	};

	// Focus leaving the menu closes it.
	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		if (
			store.popup.positionerElement &&
			store.popup.popupElement &&
			isOutsideMenuEvent(
				store,
				event.currentTarget as Element,
				event.relatedTarget as Element | null,
			)
		) {
			store.setValue(null, createChangeEventDetails(REASONS.focusOut, event));
		}
	};

	// The trigger is one of the menu's.
	$effect(() => {
		// Registered again when its element changes.
		void trigger.element;
		return untrack(() => store.addTrigger(id, trigger));
	});

	// The open item's trigger owns the popup's interactions and anchors it.
	$effect(() => {
		if (!trigger.isActiveItem) {
			return;
		}
		const triggerElement = element;
		untrack(() => store.claimContext(id, triggerElement));
	});

	// A pointer travelling from the open item's trigger blocks pointer input around the popup,
	// unless it is a finger.
	$effect(() => {
		if (trigger.isActiveItem) {
			store.popup.hover?.setBlockPointerEvents(trigger.blocksPointerEvents);
		}
	});

	const attachElement = attachRef<HTMLElement>(
		(next) => (element = next),
		() => element,
	);

	// In merge order: the roving item, hover, the List's dismissal, then the trigger's own.
	const own = $derived(
		mergePropsN([
			rovingItem.props,
			hover.props,
			dismiss?.props,
			{
				tabindex: 0,
				onmouseenter: openEvent,
				onclick,
				onpointerenter,
				onpointerdown,
				onmouseleave,
				onfocus: trigger.focus,
				onkeydown: store.popup.nested ? undefined : onkeydown,
				onfocusout,
			},
		]),
	);
	// The id the hidden owner span points `aria-owns` at: the Viewport's.
	const viewportId = $derived((store.viewportElement as HTMLElement | null)?.id || undefined);
</script>

<!-- No whitespace between the elements: it would render text beside the trigger. -->
<Part
	tag="button"
	bind:ref
	state={trigger.state}
	attrs={pressedPopupTriggerStateMapping}
	{...own}
	aria-expanded={trigger.isActiveItem}
	aria-controls={trigger.isActiveItem
		? (store.popup.popupElement as HTMLElement | null)?.id || undefined
		: undefined}
	{...{ [NAVIGATION_MENU_TRIGGER_ATTRIBUTE]: "" }}
	{@attach attachElement}
	user={rest}
	after={button.after}
/>{#if trigger.isActiveItem}<span {...guards.beforeOutside}></span><span
		aria-owns={viewportId}
		style={ownerVisuallyHidden}
	></span><span {...guards.afterOutside}></span>{/if}
