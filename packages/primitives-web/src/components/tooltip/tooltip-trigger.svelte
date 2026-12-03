<!--
  @component
  An element to attach the tooltip to. Renders a `<button>` element.
-->
<script module lang="ts">
	/** Marks an enabled tooltip trigger, so a trigger nested in another is told apart. */
	const TOOLTIP_TRIGGER_ATTRIBUTE = "data-sohedra-tooltip-trigger";
</script>

<script lang="ts" generics="Payload = unknown">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		DEFAULT_DELAY_GROUP,
		TOOLTIP_OPEN_DELAY,
		type TooltipStore,
		TooltipTriggerStore,
	} from "@sohedra/primitives-core/tooltip";
	import { flushSync } from "svelte";
	import type { FocusEventHandler, MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import {
		closest,
		contains,
		getPointerType,
		getTarget,
		isElement,
		makeEventPreventable,
		mergePropsN,
		Part,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { popupTriggerStateMapping, usePopupTrigger } from "../../foundation/popup/index.js";
	import { useCursorTrackingTrigger } from "../../foundation/position/index.js";
	import { TooltipTriggerDataAttributes } from "./tooltip-attributes.js";
	import { TooltipProviderContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipTriggerProps } from "./tooltip-types.js";

	// 1. Props
	let {
		handle,
		payload,
		disabled: disabledProp,
		delay,
		closeOnClick = true,
		closeDelay,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: TooltipTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const root = TooltipRootContext.getOr(null);
	// The delay group of the enclosing Tooltip.Provider, or the one every other tooltip shares.
	const group = TooltipProviderContext.getOr(DEFAULT_DELAY_GROUP);

	// 3. Shared behaviours
	// The pointer over this trigger, for a tooltip that follows the cursor.
	const cursor = useCursorTrackingTrigger(() => ({
		popup: tooltip.popup,
		cursor: tooltip.cursor,
		enabled: rootInteractions,
	}));
	// The trigger's tooltip is its handle's while it has one, else its Root's. Getters: they read
	// the tooltip the call returns.
	const trigger = usePopupTrigger(
		root,
		() => ({
			handle,
			id,
			get disabled(): boolean {
				return disabled;
			},
			data: { payload, closeOnClick, closeDelay: closeDelay ?? 0 },
			hover: {
				openOnHover: true,
				// While its group is active, the adjacent tooltip opens at once.
				get delay(): number {
					return openDelay();
				},
				closeDelay: group.closeDelay(closeDelay),
				get safePolygon(): boolean {
					return tooltip.hoverablePopup;
				},
				shouldOpen: () => own.mayOpenOnHover,
			},
			get dismissEnabled(): boolean {
				return rootInteractions;
			},
		}),
		{ part: "Tooltip.Trigger", kindProps: cursor.props, view: (store) => store.popup },
	);
	const tooltip: TooltipStore<unknown, WebTypes> = $derived(trigger.popup);
	// Disabled when its own `disabled` or the Root's says so: a disabled Root never opens, so a
	// trigger that opened it would only report an opening and its undoing.
	const disabled: boolean = $derived(disabledProp || tooltip.disabled);
	// The group's state isn't reactive: its delay is asked when the pointer arrives.
	const openDelay = (): number => group.openDelay(delay, TOOLTIP_OPEN_DELAY);
	// The Root's dismissal and cursor tracking reach the trigger while it owns the tooltip (or the
	// cursor is tracked) and the tooltip's interactions run.
	const rootInteractions: boolean = $derived(
		tooltip.appliesRootTriggerProps(id) && tooltip.interactionPropsActive,
	);
	// The trigger's state, a nested trigger under the pointer, and a press cancelling an open.
	const own = new TooltipTriggerStore<WebTypes>(
		() => ({
			tooltip,
			id,
			disabled,
			closeOnClick,
			get openDelay(): number {
				return openDelay();
			},
		}),
		{ scheduler: webScheduler, flush: flushSync },
	);
	own.connect();
	group.connectMember({
		get id() {
			return tooltip.popup.defaultPopupId;
		},
		get open() {
			return own.state.open;
		},
		get popupOpen() {
			return tooltip.popup.open;
		},
		setInstantPhase: (value) => tooltip.setInstantPhase(value),
		capture() {
			const current = tooltip;
			return {
				setInstantPhase: current.setInstantPhase,
				closeForSibling: current.closeForSibling,
			};
		},
	});

	// 4. Own wiring
	// Whether `target` is in an enabled tooltip trigger nested in `element`, this trigger.
	function overNestedTrigger(element: Element, target: EventTarget | null): boolean {
		if (!isElement(target)) {
			return false;
		}
		const nearest = closest(target, `[${TOOLTIP_TRIGGER_ATTRIBUTE}]`);
		return nearest !== null && nearest !== element && contains(element, nearest);
	}

	const onmouseover: MouseEventHandler<HTMLElement> = (event) => {
		const target = getTarget(event);
		own.over(event, {
			trigger: event.currentTarget,
			overNestedTrigger: overNestedTrigger(event.currentTarget, target),
			insideTrigger: isElement(target) && contains(event.currentTarget, target),
		});
	};
	// A nested trigger's focus belongs to it, not to this one.
	const onfocusin: FocusEventHandler<HTMLElement> = (event) => {
		if (overNestedTrigger(event.currentTarget, getTarget(event))) {
			makeEventPreventable(event).preventSohedraHandler();
		}
	};
	const onmouseleave: MouseEventHandler<HTMLElement> = () => own.leave();
	const onpointerenter: PointerEventHandler<HTMLElement> = (event) =>
		own.pointerEnter(getPointerType(event));
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) =>
		own.pointerDown(event, getPointerType(event));
	const onclick: MouseEventHandler<HTMLElement> = (event) => own.click(event);

	// The trigger's own handlers and the shared behaviour handle the same events, so they are
	// merged here, the trigger's own first; `Part` merges the user's props over them.
	const handlers = $derived(
		mergePropsN([
			trigger.props,
			{ onmouseover, onfocusin, onmouseleave, onpointerenter, onpointerdown, onclick },
		]),
	);
	// The trigger's own markers: an attribute name held in a constant can't be written on the tag.
	const markers = $derived({
		[TooltipTriggerDataAttributes.triggerDisabled]: disabled ? "" : undefined,
		[TOOLTIP_TRIGGER_ATTRIBUTE]: disabled ? undefined : "",
	});
</script>

<Part
	tag="button"
	bind:ref
	state={own.state}
	attrs={popupTriggerStateMapping}
	{...handlers}
	{id}
	{...markers}
	user={rest}
/>
