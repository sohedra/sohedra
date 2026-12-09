<!--
  A menu with a 10s opacity transition whose popup marks `data-enter` while open and not starting,
  and reports its state; `ancestorContainer` portals it into the wrapper, set once it mounts.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuPopupState } from "#lib/components/menu/menu-types.js";

	import PartsStateRecorder from "./menu-parts-state-recorder.svelte";

	type PopupState = Pick<MenuPopupState, "open" | "transitionStatus">;

	let {
		controlled,
		keepMounted,
		defaultOpen,
		onState,
		onOpenChangeComplete,
		ancestorContainer = false,
	}: {
		controlled: boolean;
		keepMounted: boolean;
		defaultOpen: boolean;
		onState: (state: PopupState) => void;
		onOpenChangeComplete: (open: boolean) => void;
		ancestorContainer?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(defaultOpen);
	let container: HTMLElement | null = $state(null);
</script>

{#snippet content()}
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal
		{keepMounted}
		container={ancestorContainer ? container : undefined}
		data-testid="portal"
	>
		<Menu.Positioner>
			<Menu.Popup class="transition-state-popup">
				{#snippet render({ props, state, children })}
					<div
						{...props}
						data-enter={(state.open && state.transitionStatus !== "starting") || undefined}
					>
						{@render children?.()}
						<PartsStateRecorder
							state={{ open: state.open, transitionStatus: state.transitionStatus }}
							{onState}
						/>
					</div>
				{/snippet}
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

<div bind:this={container} data-testid="container">
	{#if controlled}
		<Menu.Root bind:open {defaultOpen} {onOpenChangeComplete}>{@render content()}</Menu.Root>
	{:else}
		<Menu.Root {defaultOpen} {onOpenChangeComplete}>{@render content()}</Menu.Root>
	{/if}
</div>

<style>
	:global(.transition-state-popup) {
		opacity: 0;
		transition: opacity 10s linear;
	}
	:global(.transition-state-popup[data-enter]) {
		opacity: 1;
	}
</style>
