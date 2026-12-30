<!--
  @component
  An area that opens the menu on a right click, or on Shift+F10 or the menu key while focus is in it. Renders a
  `<box>` element.
-->
<script module lang="ts">
	/** The right clicks that opened a menu: an area around that one leaves them to it. */
	const taken = new WeakSet<MouseEvent>();
</script>

<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import { ContextMenuTriggerStore } from "@sohedra/primitives-core/context-menu";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { on } from "svelte/events";

	import {
		attachmentProps,
		mergePropsN,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { MenuRootContext } from "../menu/menu-context.js";
	import { isOverMenuTree } from "../menu/menu-press.js";
	import {
		addContextMenuArea,
		contextMenuAreaAround,
		isPressOver,
		RIGHT_BUTTON,
	} from "./context-menu-areas.js";
	import { ContextMenuRootContext } from "./context-menu-context.js";
	import type { ContextMenuTriggerProps } from "./context-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ContextMenuTriggerProps = $props();

	// 2. Store and context
	const contextMenu = ContextMenuRootContext.get("ContextMenu.Trigger");
	const menu = MenuRootContext.get("ContextMenu.Trigger");
	const { scheduler, tree, focus } = usePlatform();
	// Boundary: an app that `render` started has its root element.
	const root = elementOf(useRenderer().root)!;
	const trigger = new ContextMenuTriggerStore<OpenTUITypes>({
		menu,
		contextMenu,
		scheduler,
		tree,
	});
	trigger.connect();

	// 4. Own wiring
	let element: OpenTUIElement | null = $state.raw(null);
	/** Whether the right button that opened the menu is still down. */
	let isHeld = $state(false);

	const detailsOf = (event: MouseEvent | KeyEvent) =>
		createChangeEventDetails<typeof REASONS.triggerPress, {}, OpenTUITypes>(
			REASONS.triggerPress,
			event,
		);
	/** Opens the menu at the mouse. Returns whether it did: not while it is disabled. */
	function rightClicked(event: MouseEvent): boolean {
		if (menu.disabled) return false;
		menu.popup.setOpenMethod("mouse");
		const point = { x: event.x, y: event.y };
		isHeld = trigger.rightClicked(point, detailsOf(event), { eventType: "click" });
		if (isPressOver(event)) {
			isHeld = false;
			trigger.released({ target: null, rootOwnerId: null }, event);
		}
		return true;
	}
	function onMouseDown(event: MouseEvent) {
		if (event.button !== RIGHT_BUTTON || taken.has(event)) return;
		if (rightClicked(event)) {
			taken.add(event);
		}
	}
	/** A press that a menu's backdrop handed on: the app's own handler hears it first, as any. */
	function onPassedPress(event: MouseEvent) {
		// Boundary: the merge holds a box's handlers.
		const { onMouseDown: heard } = mergePropsN([
			{ onMouseDown },
			{ onMouseDown: rest.onMouseDown },
		]);
		(heard as typeof onMouseDown)(event);
	}
	const attachment = attachmentProps((node) => {
		element = node;
		const forget = addContextMenuArea(node, onPassedPress);
		return () => {
			element = null;
			forget();
		};
	});
	// The release of that press, wherever it is: held for a while and let go beside the menu, it closes that.
	$effect(() => {
		if (!isHeld) return;
		// Closed before that, the menu has nothing to wait for.
		if (!menu.popup.open) {
			isHeld = false;
			return;
		}
		const onMouseUp = (event: MouseEvent) => {
			if (!isHeld) return;
			isHeld = false;
			const rootOwnerId = isOverMenuTree(menu, event) ? menu.rootId : null;
			trigger.released({ target: elementOf(event.target), rootOwnerId }, event);
		};
		// Another press: the button is up, though the app kept its release from here.
		const onMouseDown = (event: MouseEvent) => {
			if (!taken.has(event)) {
				isHeld = false;
			}
		};
		// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
		const stops = [
			on(root as never, "MouseUp", onMouseUp as never),
			on(root as never, "MouseDown", onMouseDown as never),
		];
		return () => {
			for (const stop of stops) {
				stop();
			}
		};
	});
	// The keys that open a context menu in a browser, on whatever has the focus in the area.
	$effect(() => {
		const focused = focus.record.element;
		if (!element || !focused || !element.contains(focused) || menu.disabled) return;
		// Boundary: an element with focus has its renderable.
		const box = focused.renderable as Renderable;
		if (contextMenuAreaAround(box) !== element) return;
		const onKeyDown = (event: KeyEvent) => {
			const opens = event.name === "menu" || (event.name === "f10" && event.shift);
			if (!opens || event.defaultPrevented) return;
			event.preventDefault();
			menu.popup.setOpenMethod("keyboard");
			const point = { x: box.x, y: box.y + box.height - 1 };
			trigger.open(point, false, detailsOf(event), { eventType: "click", keyboardClick: true });
		};
		return on(focused as never, "KeyDown", onKeyDown as never);
	});
</script>

<Part bind:ref state={trigger.state} {onMouseDown} {...attachment} user={rest} />
