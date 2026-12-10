<!--
  The `popupFocusPropsTests` tree for Menu: an input, a menu (trigger "Open", popup with optional
  inputs and a "Close" item), and a target input after it. `finalFocus` is a factory given the
  focus targets. Menu.Popup takes no `initialFocus`, so the suite runs without it.
-->
<script lang="ts" module>
	import type { FocusTarget } from "#lib/foundation/focus/index.js";

	export interface FocusTargets {
		/** An input rendered after the popup, outside of it. */
		readonly outside: HTMLInputElement | null;
		/** The second of two inputs rendered inside the popup. */
		readonly inside: HTMLInputElement | null;
	}

	/** A plain value, or a factory that builds the prop value from the test's focus targets. */
	export type FocusPropFactory = boolean | undefined | ((targets: FocusTargets) => FocusTarget);
</script>

<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		finalFocus,
		withPopupInputs = false,
	}: {
		finalFocus?: FocusPropFactory;
		withPopupInputs?: boolean;
	} = $props();

	let outside: HTMLInputElement | null = $state(null);
	let inside: HTMLInputElement | null = $state(null);

	const targets: FocusTargets = {
		get outside() {
			return outside;
		},
		get inside() {
			return inside;
		},
	};

	const resolve = (value: FocusPropFactory): FocusTarget =>
		typeof value === "function" ? value(targets) : value;
</script>

<div>
	<input data-testid="outside-before" />
	<Menu.Root>
		<Menu.Trigger>Open</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup finalFocus={resolve(finalFocus)}>
					{#if withPopupInputs}
						<input data-testid="inside-1" />
						<input data-testid="inside-2" bind:this={inside} />
					{/if}
					<Menu.Item>Close</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<input data-testid="outside-target" bind:this={outside} />
</div>
