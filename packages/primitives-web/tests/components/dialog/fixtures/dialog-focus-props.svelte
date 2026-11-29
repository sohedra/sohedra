<!--
  The `popupFocusPropsTests` tree for Dialog: an input, a dialog (trigger "Open", popup with
  optional inputs and a "Close" button), and a target input after it. `modal` picks the modal tree
  (with a Backdrop) or the non-modal one. `initialFocus` and `finalFocus` are factories given the
  focus targets (refs in the original; here the targets are getters of the bound elements).
-->
<script lang="ts" module>
	import type { FocusTarget } from "#lib/foundation/focus/index.js";

	export interface FocusTargets {
		/** An input rendered after the dialog, outside of it. */
		readonly outside: HTMLInputElement | null;
		/** The second of two inputs rendered inside the popup. */
		readonly inside: HTMLInputElement | null;
	}

	/** A plain value, or a factory that builds the prop value from the test's focus targets. */
	export type FocusPropFactory = boolean | undefined | ((targets: FocusTargets) => FocusTarget);
</script>

<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		modal = true,
		initialFocus,
		finalFocus,
		withPopupInputs = false,
	}: {
		modal?: boolean;
		initialFocus?: FocusPropFactory;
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
	<Dialog.Root {modal}>
		<Dialog.Trigger>Open</Dialog.Trigger>
		<Dialog.Portal>
			{#if modal}<Dialog.Backdrop />{/if}
			<Dialog.Popup initialFocus={resolve(initialFocus)} finalFocus={resolve(finalFocus)}>
				{#if withPopupInputs}
					<input data-testid="inside-1" />
					<input data-testid="inside-2" bind:this={inside} />
				{/if}
				<Dialog.Close>Close</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
	<input data-testid="outside-target" bind:this={outside} />
</div>
