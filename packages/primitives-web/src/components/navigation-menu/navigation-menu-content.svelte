<!--
  @component
  A container for the content of the navigation menu item that is moved into the popup when the
  item is active. Renders a `<div>` element.
-->
<script lang="ts">
	import {
		type CompositeItemFacts,
		RovingFocus,
	} from "@sohedra/primitives-core/foundation/composite";
	import { NavigationMenuContentStore } from "@sohedra/primitives-core/navigation-menu";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler } from "svelte/elements";

	import { InCompositeContext } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusRoot } from "../../foundation/composite/index.js";
	import { FOCUS_GUARD_ATTRIBUTE } from "../../foundation/focus/index.js";
	import {
		contains,
		DirectionContext,
		getTarget,
		mergePropsN,
		Part,
		webPlatform,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { attachPresenceExit } from "../../foundation/presence/index.js";
	import { contentStateMapping } from "./navigation-menu-attributes.js";
	import {
		NavigationMenuItemContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type { NavigationMenuContentProps } from "./navigation-menu-types.js";

	// 1. Props
	let {
		keepMounted = false,
		ref = $bindable(null),
		...rest
	}: NavigationMenuContentProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Content");
	const item = NavigationMenuItemContext.get("NavigationMenu.Content");
	const direction = DirectionContext.current();
	const content = new NavigationMenuContentStore<WebTypes>(
		() => ({ itemValue: item.value, keepMounted }),
		{ root: store, scheduler: webScheduler },
	);
	content.connect();
	// The content's links and triggers are a roving tab stop of their own.
	const roving = new RovingFocus<WebTypes, CompositeItemFacts>(
		() => ({ rtl: direction.direction === "rtl", disabled: false }),
		{ order: webPlatform.order, modifierKeys: [] },
	);
	CompositeRootContext.set(roving);
	InCompositeContext.set(true);

	// 3. Shared behaviours
	const rovingRoot = useRovingFocusRoot(roving);

	// 4. Own wiring
	// Where the content moves: the Viewport's container while it renders there.
	const container = $derived(
		content.placement === "viewport" ? (store.contentContainer as HTMLElement | null) : null,
	);

	const onfocusin: FocusEventHandler<HTMLElement> = (event) => {
		const target = getTarget(event) as Element | null;
		if (!target?.hasAttribute(FOCUS_GUARD_ATTRIBUTE)) {
			content.setFocusInside(true);
		}
	};

	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		if (!contains(event.currentTarget as Element, event.relatedTarget as Element | null)) {
			content.setFocusInside(false);
		}
	};

	// Moves the element into the Viewport's container.
	const attachMove: Attachment<HTMLElement> = (element) => {
		const target = untrack(() => container);
		if (!target) {
			return;
		}
		target.appendChild(element);
		return () => element.remove();
	};

	// The open content is the one whose changes resize the popup.
	const attachCurrent: Attachment<HTMLElement> = (element) => {
		// Follows the content's open state while the element is mounted.
		$effect(() => {
			if (content.open) {
				untrack(() => store.setCurrentContent(element));
			}
		});
	};

	// An exiting content waits for its animations before it unmounts.
	const attachExit = attachPresenceExit(content.presence);

	const own = $derived(
		mergePropsN([
			rovingRoot.props,
			content.exiting
				? { style: "position: absolute; top: 0; left: 0", inert: content.inert || undefined }
				: { onfocusin, onfocusout },
			content.placement === "inline" || content.hidden ? { hidden: true } : undefined,
		]),
	);
</script>

<!--
  In the Viewport, the element must stay the only node of its block, because it is moved there:
  the `{#key}` re-creates it for a new container.
-->
{#if content.placement === "inline"}
	<Part tag="div" bind:ref state={content.state} attrs={contentStateMapping} {...own} user={rest} />
{:else if content.placement === "viewport" && container}
	{#key container}
		<Part
			tag="div"
			bind:ref
			state={content.state}
			attrs={contentStateMapping}
			{...own}
			{@attach attachMove}
			{@attach attachCurrent}
			{@attach attachExit}
			user={rest}
		/>
	{/key}
{/if}
