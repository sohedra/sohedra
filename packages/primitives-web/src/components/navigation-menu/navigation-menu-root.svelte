<!--
  @component
  Groups all parts of the navigation menu. Renders a `<nav>` element at the root, or `<div>`
  element when nested.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Value = any">
	import { focusMovedAway } from "@sohedra/primitives-core/foundation/focus";
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { isNestedInPopup } from "@sohedra/primitives-core/foundation/popup";
	import {
		type NavigationMenuReturnFocus,
		NavigationMenuStore,
	} from "@sohedra/primitives-core/navigation-menu";
	import { untrack } from "svelte";

	import {
		activeElement,
		attachRef,
		contains,
		createChangeEventDetails,
		fallbackEvent,
		isHTMLElement,
		ownerDocument,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import {
		PopupDialogContext,
		PopupNodeContext,
		usePopupRootDeps,
		usePopupUnmount,
	} from "../../foundation/popup/index.js";
	import { NavigationMenuPositionerCssVariables } from "./navigation-menu-attributes.js";
	import {
		NavigationMenuGuardsContext,
		NavigationMenuRootContext,
		NavigationMenuSizeResetContext,
	} from "./navigation-menu-context.js";
	import { setSharedFixedSize } from "./navigation-menu-sizing.svelte.js";
	import type { NavigationMenuRootProps } from "./navigation-menu-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		onOpenChangeComplete,
		delay,
		closeDelay,
		orientation,
		ref = $bindable(null),
		...rest
	}: NavigationMenuRootProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const parentNodeId = PopupNodeContext.getOr(null);
	const parent = NavigationMenuRootContext.getOr(null);
	const nested = isNestedInPopup(parentNodeId, PopupDialogContext.getOr(null));
	const store = new NavigationMenuStore<Value, WebTypes>(
		() => ({ defaultValue, onValueChange, onOpenChangeComplete, delay, closeDelay, orientation }),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			...usePopupRootDeps(sohedraId(uid), { tree: nested ? "join" : "own" }),
			parent,
			nodeId: sohedraId(`${uid}-node`),
			parentNodeId,
		},
	);
	store.connect();
	NavigationMenuRootContext.set(store as NavigationMenuStore<unknown, WebTypes>);
	NavigationMenuGuardsContext.set({
		beforeInside: null,
		afterInside: null,
		beforeOutside: null,
		afterOutside: null,
	});
	NavigationMenuSizeResetContext.set({ controller: null, owner: null });
	PopupNodeContext.set(store.treeNodeId);

	// 3. Shared behaviours
	// A closed popup unmounts after its exit animations.
	usePopupUnmount(store.popup);
	// Without a Positioner, a closed popup unmounts after the Viewport's inner animations.
	usePopupUnmount(store.popup, () => ({
		element: store.viewportTargetElement as HTMLElement | null,
	}));

	// 4. Own wiring
	// The Positioner's fixed size, read back from its variables.
	function positionerFixedSize(positioner: HTMLElement) {
		const style = positioner.style;
		const width =
			parseFloat(style.getPropertyValue(NavigationMenuPositionerCssVariables.positionerWidth)) || 0;
		const height =
			parseFloat(style.getPropertyValue(NavigationMenuPositionerCssVariables.positionerHeight)) ||
			0;
		return width > 0 && height > 0 ? { width, height } : null;
	}

	// After a close that returns focus: focuses the trigger unless focus moved elsewhere.
	function returnFocus({ trigger, focused }: NavigationMenuReturnFocus<WebTypes>) {
		const popup = store.popup.popupElement as HTMLElement | null;
		const active = activeElement(ownerDocument(store.rootElement as HTMLElement | null));
		if (
			isHTMLElement(trigger) &&
			popup &&
			!focusMovedAway({
				onBody: active === ownerDocument(popup).body,
				inside: contains(popup, active),
			})
		) {
			trigger.focus({ preventScroll: true });
			focused();
		}
	}

	// A closing popup keeps the size it had, so its exit animation doesn't jump.
	$effect(() => {
		const popup = store.popup.popupElement as HTMLElement | null;
		const positioner = store.popup.positionerElement as HTMLElement | null;
		if (store.popup.open || !popup || !positioner) {
			return;
		}
		untrack(() => {
			const size = positionerFixedSize(positioner);
			if (size) {
				setSharedFixedSize(popup, positioner, size.width, size.height);
			}
		});
	});

	// The store asks for focus to return after a close.
	$effect(() => store.menuEvents.on("returnfocus", returnFocus));

	const attachRoot = attachRef<HTMLElement>(
		(element) => store.setRootElement(element),
		() => store.rootElement as HTMLElement | null,
	);

	/** Closes the navigation menu imperatively. */
	export function close(): void {
		store.close(createChangeEventDetails(REASONS.imperativeAction, fallbackEvent()));
	}

	/** Ends the closing phase after an externally controlled closing animation finishes. */
	export function unmount(): void {
		store.popup.unmount();
	}
</script>

{#if nested}
	<Part tag="div" bind:ref state={store.state} {@attach attachRoot} user={rest} />
{:else}
	<Part tag="nav" bind:ref state={store.state} {@attach attachRoot} user={rest} />
{/if}
