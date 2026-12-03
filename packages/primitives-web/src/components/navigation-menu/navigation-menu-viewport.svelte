<!--
  @component
  The clipping viewport of the navigation menu's current content. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import type { FocusEventHandler } from "svelte/elements";

	import { attachRef, contains, Part } from "../../foundation/kernel/index.js";
	import {
		NavigationMenuGuardsContext,
		NavigationMenuPositionerContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import { useViewportGuards } from "./navigation-menu-guards.js";
	import type {
		NavigationMenuViewportProps,
		NavigationMenuViewportState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let {
		id: idProp,
		ref = $bindable(null),
		children,
		...rest
	}: NavigationMenuViewportProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Viewport");
	const hasPositioner = NavigationMenuPositionerContext.getOr(null) !== null;
	const state: NavigationMenuViewportState = {};

	// 3. Shared behaviours
	const guards = useViewportGuards(
		store,
		NavigationMenuGuardsContext.get("NavigationMenu.Viewport"),
	);

	// 4. Own wiring
	// Without a Positioner, the guards render only while a trigger owns the popup.
	const showGuards = $derived(hasPositioner || store.hasActiveContext);

	// Focus leaving an inline Viewport for anything but its trigger makes it inert, so Tab doesn't
	// loop through it.
	const onfocusout: FocusEventHandler<HTMLElement> = (event) => {
		const relatedTarget = event.relatedTarget as Element | null;
		if (
			relatedTarget &&
			!contains(event.currentTarget as Element, relatedTarget) &&
			relatedTarget !== store.popup.anchorElement
		) {
			store.setViewportInert(true);
		}
	};

	const attachViewport = attachRef<HTMLElement>(
		(element) => store.setViewportElement(element),
		() => store.viewportElement as HTMLElement | null,
	);
	const attachTarget = attachRef<HTMLElement>(
		(element) => store.setViewportTargetElement(element),
		() => store.viewportTargetElement as HTMLElement | null,
	);
</script>

<!-- Without a Positioner, the Viewport holds the guards and the element contents move into. -->
{#snippet inline({ state }: { state: NavigationMenuViewportState })}
	{#if showGuards}<span {...guards.beforeInside}></span>{/if}
	<div {@attach attachTarget}>{@render children?.({ state })}</div>
	{#if showGuards}<span {...guards.afterInside}></span>{/if}
{/snippet}

{#if hasPositioner}
	{#if showGuards}<span {...guards.beforeInside}></span>{/if}
	<Part
		tag="div"
		bind:ref
		{state}
		id={partId(idProp, sohedraId(uid))}
		{onfocusout}
		{@attach attachViewport}
		user={{ ...rest, children }}
	/>
	{#if showGuards}<span {...guards.afterInside}></span>{/if}
{:else}
	<Part
		tag="div"
		bind:ref
		{state}
		id={partId(idProp, sohedraId(uid))}
		{onfocusout}
		inert={store.viewportInert || undefined}
		{@attach attachViewport}
		user={rest}
		body={inline}
	/>
{/if}
