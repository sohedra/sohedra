<!--
  @component
  The Portal part of every popup: it moves the popup's subtree into another container (`<body>` by
  default) and, for a popup that takes focus, manages focus across the move. Renders a `<div>`
  element, with the outside focus guards around it while a non-modal popup inside is open.
-->
<script lang="ts" generics="State extends object">
	import { type Snippet, untrack } from "svelte";

	import { Part, type PartUserProps, type Props as ElementProps } from "../kernel/index.js";
	import { ownerVisuallyHidden, useFocusPortal } from "./portal-focus.svelte.js";
	import { usePortalMove } from "./portal-move.svelte.js";
	import type { PortalContainer } from "./portal-types.js";

	interface Props {
		state: State;
		/** Whether the portal renders: the popup is mounted, or the portal keeps it mounted. */
		mounted: boolean;
		/** The `container` prop: where the portal element goes. */
		container: PortalContainer;
		/**
		 * Whether focus is managed across the move: for a popup that takes focus. One that never
		 * does (a tooltip) only moves its element. Read once.
		 * @default true
		 */
		managesFocus?: boolean | undefined;
		/** The portal element's id: the user's, else the generated one. */
		id: string;
		/**
		 * For the portal element: marks the presses in the portal that are inside the popups the popup
		 * is nested in. It holds an attachment.
		 */
		inside: ElementProps;
		/**
		 * What the portal element renders before the user's children (a modal dialog's internal
		 * backdrop, which blocks the page).
		 */
		before?: Snippet | undefined;
		/**
		 * The role of the hidden `aria-owns` owner: `group` under a parent whose role allows only
		 * some children (a menu's or a menubar's). Absent, it has none.
		 */
		ownerRole?: string | undefined;
		ref?: HTMLDivElement | null | undefined;
		user: PartUserProps<State>;
	}

	// 1. Props
	let {
		state,
		mounted,
		container,
		managesFocus = true,
		id,
		inside,
		before,
		ownerRole,
		ref = $bindable(null),
		user,
	}: Props = $props();

	// 3. Shared behaviours
	// A popup that takes focus has its portal manage focus across the move.
	const focusPortal = untrack(() => managesFocus) ? useFocusPortal(() => ({ container })) : null;
	const portal = focusPortal ?? usePortalMove(() => ({ container }));
</script>

{#snippet body({ state: portalState }: { state: State })}
	{@render before?.()}
	{@render user.children?.({ state: portalState })}
{/snippet}

<!--
  The portal element must stay the only node of its block, because the portal moves that node
  into another container: the `{#key}` re-creates it for a new container, and nothing else
  renders beside it.
-->
{#if mounted}
	{#if focusPortal?.guarded}<span {...focusPortal.guardBefore}></span><span
			role={ownerRole}
			aria-owns={id}
			style={ownerVisuallyHidden}
		></span>{/if}
	{#if portal.container}
		{#key portal.container}
			<Part
				tag="div"
				bind:ref
				{state}
				{id}
				{...portal.props}
				{...inside}
				{user}
				body={before ? body : undefined}
			/>
		{/key}
	{/if}
	{#if focusPortal?.guarded}<span {...focusPortal.guardAfter}></span>{/if}
{/if}
