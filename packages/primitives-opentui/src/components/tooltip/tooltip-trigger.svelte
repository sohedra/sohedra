<!--
  @component
  An element to attach the tooltip to. Renders a focusable `<box>` element.
-->
<script module lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	/** The tooltip triggers that are on, so one nested in another is told apart. */
	const enabledTriggers = new WeakSet<OpenTUIElement>();
</script>

<script lang="ts" generics="Payload = unknown">
	import type { MouseEvent } from "@opentui/core";
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import {
		TOOLTIP_OPEN_DELAY,
		type TooltipStore,
		TooltipTriggerStore,
	} from "@sohedra/primitives-core/tooltip";
	import { elementOf } from "@sohedra/svelte-opentui";

	import {
		attachmentProps,
		mergePropsN,
		type OpenTUITypes,
		Part,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { usePopupTrigger } from "../../foundation/popup/index.js";
	import { useCursorTrackingTrigger } from "../../foundation/position/index.js";
	import { TooltipProviderContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipTriggerProps } from "./tooltip-types.js";

	// 1. Props
	let {
		handle,
		payload,
		disabled,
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
	const group = TooltipProviderContext.current();

	// 3. Shared behaviours
	// The trigger's tooltip is its handle's while it has one, else its Root's. Getters: they read
	// the tooltip the call returns.
	const trigger = usePopupTrigger(
		root,
		() => ({
			handle,
			id,
			get disabled(): boolean {
				return own.disabled;
			},
			data: { payload, closeOnClick, closeDelay: closeDelay ?? 0 },
			hover: {
				openOnHover: true,
				// While its group is active, the adjacent tooltip opens at once.
				get delay(): number {
					return openDelay();
				},
				closeDelay: group.closeDelay(closeDelay) ?? 0,
				get safePolygon(): boolean {
					return tooltip.hoverablePopup;
				},
				shouldOpen: () => own.mayOpenOnHover,
				left: () => own.leave(),
			},
			get dismissEnabled(): boolean {
				return rootInteractions;
			},
		}),
		{ part: "Tooltip.Trigger" },
	);
	const tooltip: TooltipStore<unknown, OpenTUITypes> = $derived(trigger.store);
	// The group's state isn't reactive: its delay is asked when the mouse arrives.
	const openDelay = (): number => group.openDelay(delay, TOOLTIP_OPEN_DELAY);
	// The Root's dismissal and cursor tracking reach the trigger while it owns the tooltip (or the
	// cursor is tracked) and the tooltip's interactions run.
	const rootInteractions: boolean = $derived(
		tooltip.appliesRootTriggerProps(id) && tooltip.interactionPropsActive,
	);
	// The mouse on this trigger, for a tooltip that follows it.
	const cursor = useCursorTrackingTrigger(() => ({
		popup: tooltip.popup,
		cursor: tooltip.cursor,
		triggerElement: trigger.element,
		enabled: rootInteractions,
	}));
	// The trigger's state, a nested trigger under the mouse, and a press cancelling an open.
	const own = new TooltipTriggerStore<OpenTUITypes>(
		() => ({
			tooltip,
			id,
			disabled,
			closeOnClick,
			get openDelay(): number {
				return openDelay();
			},
		}),
		{ scheduler: usePlatform().scheduler, group },
	);
	own.connect();

	// 4. Own wiring
	/** Whether the mouse is on an enabled tooltip trigger nested in this one. */
	function isOverNestedTrigger({ target }: MouseEvent, element: OpenTUIElement): boolean {
		for (let at = target; at && at !== element.renderable; at = at.parent) {
			const inner = elementOf(at);
			if (inner && enabledTriggers.has(inner)) return true;
		}
		return false;
	}
	function onMouseOver(event: MouseEvent) {
		const element = trigger.element;
		if (!element) return;
		own.pointerEnter("mouse");
		own.over(event, {
			trigger: element,
			overNestedTrigger: isOverNestedTrigger(event, element),
			insideTrigger: true,
		});
	}
	// The trigger's own handlers run first: they know of a trigger nested in it, which hover asks for.
	const handlers = mergePropsN([
		cursor.props,
		trigger.props,
		{ onMouseOver, onMouseDown: (event: MouseEvent) => own.pointerDown(event, "mouse") },
		attachmentProps((element) => {
			// The trigger is told apart from one around it while it is on.
			$effect(() => {
				if (own.disabled) return;
				enabledTriggers.add(element);
				return () => void enabledTriggers.delete(element);
			});
		}),
	]);
</script>

<Part bind:ref state={own.state} focusable {...handlers} {id} user={rest} />
