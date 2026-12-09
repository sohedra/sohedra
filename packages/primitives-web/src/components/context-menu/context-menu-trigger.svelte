<!--
  @component
  An area that opens the menu on right click or long press. Renders a `<div>` element.
-->
<script lang="ts">
	import { ContextMenuTriggerStore } from "@sohedra/primitives-core/context-menu";
	import { type Point, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { on } from "svelte/events";

	import { rootOwnerIdOf } from "../../foundation/focus/index.js";
	import {
		contains,
		createChangeEventDetails,
		getTarget,
		ownerDocument,
		ownerWindow,
		Part,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { pressedPopupTriggerStateMapping } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "../menu/menu-context.js";
	import { ContextMenuRootContext } from "./context-menu-context.js";
	import type { ContextMenuTriggerProps } from "./context-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ContextMenuTriggerProps = $props();

	// 2. Store and context
	const contextMenu = ContextMenuRootContext.get("ContextMenu.Trigger");
	const menu = MenuRootContext.get("ContextMenu.Trigger");
	// The long press that opens the menu on touch, and the release that ends a right click.
	const trigger = new ContextMenuTriggerStore<WebTypes>({
		menu,
		contextMenu,
		scheduler: webScheduler,
	});
	trigger.connect();

	// 4. Own wiring
	// Bookkeeping nothing renders: the pending release listener.
	let stopReleaseListener: (() => void) | null = null;

	// A `contextmenu` or touch event has no click count: a keyboard-like press.
	function openSource(event: MouseEvent | TouchEvent) {
		return { keyboardClick: !("detail" in event) || event.detail === 0 };
	}

	// On the window: it runs after every handler on the document, an item's included, so an item
	// sees the release first.
	function onWindowMouseUp(event: MouseEvent) {
		stopReleaseListener = null;
		const target = getTarget(event) as Element | null;
		trigger.released(
			{
				insidePositioner: contains(menu.popup.positionerElement as Element | null, target),
				rootOwnerId: rootOwnerIdOf(target),
			},
			event,
		);
	}

	function oncontextmenu(event: MouseEvent) {
		// A disabled menu leaves the native context menu alone.
		if (menu.disabled) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const point: Point = { x: event.clientX, y: event.clientY };
		const details = createChangeEventDetails(REASONS.triggerPress, event);
		trigger.rightClicked(point, details, openSource(event));
		// A listener from a previous right click that never saw its release is replaced.
		stopReleaseListener?.();
		const win = ownerWindow(event.currentTarget as Element);
		// Native: a one-shot listener (`once`), which `on` doesn't take.
		win.addEventListener("mouseup", onWindowMouseUp, { once: true });
		stopReleaseListener = () => win.removeEventListener("mouseup", onWindowMouseUp);
	}

	function ontouchstart(event: TouchEvent) {
		const touches = event.touches.length;
		const touch = event.touches[0];
		// A single finger starts a long press (and keeps it from outer triggers); more cancel it.
		if (touches === 1 && !menu.disabled) {
			event.stopPropagation();
		}
		trigger.touchStarted({ x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 }, touches, (point) =>
			trigger.open(
				point,
				true,
				createChangeEventDetails(REASONS.triggerPress, event),
				openSource(event),
			),
		);
	}

	function ontouchmove(event: TouchEvent) {
		const touch = event.touches[0];
		trigger.longPress.move(
			{ x: touch?.clientX ?? 0, y: touch?.clientY ?? 0 },
			event.touches.length,
		);
	}

	// The native context menu stays closed over the trigger and the backdrops, also when a user
	// handler skipped ours.
	const attachTrigger = (element: HTMLElement) => {
		// Listens on the trigger's document while the menu is enabled.
		$effect(() => {
			if (menu.disabled) {
				return;
			}
			const doc = ownerDocument(element);
			const onContextMenu = (event: MouseEvent) => {
				const target = getTarget(event) as Element | null;
				if (
					contains(element, target) ||
					contains(contextMenu.internalBackdrop as Element | null, target) ||
					contains(contextMenu.backdrop as Element | null, target)
				) {
					event.preventDefault();
				}
			};
			return on(doc, "contextmenu", onContextMenu);
		});
	};

	// An unmounted trigger leaves no listener behind.
	$effect(() => () => {
		stopReleaseListener?.();
		stopReleaseListener = null;
	});
</script>

<Part
	tag="div"
	bind:ref
	state={trigger.state}
	attrs={pressedPopupTriggerStateMapping}
	{oncontextmenu}
	{ontouchstart}
	{ontouchmove}
	ontouchend={() => trigger.longPress.cancel()}
	ontouchcancel={() => trigger.longPress.cancel()}
	style="-webkit-touch-callout: none"
	{@attach attachTrigger}
	user={rest}
/>
