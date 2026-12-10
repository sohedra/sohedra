<!--
  The focus manager's `App` and `RadioApp` on a Dialog: a trigger, the popup and a tabbable `last`
  element. `content` picks the popup's children. The buttons carry `tabindex="0"`: WebKit's Tab
  skips a button without one.
-->
<script lang="ts">
	import type { DialogPopupProps, DialogRootProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		popupProps = {},
		content = "app",
	}: {
		open?: boolean;
		rootProps?: Partial<DialogRootProps>;
		popupProps?: Partial<DialogPopupProps>;
		content?: "app" | "autofocus" | "radios" | "empty";
	} = $props();
</script>

<Dialog.Root bind:open {...rootProps}>
	<Dialog.Trigger data-testid="reference">Open</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Popup data-testid="floating" {...popupProps}>
			{#if content === "app" || content === "autofocus"}
				<button tabindex="0" data-testid="one">close</button>
				<button tabindex="0" data-testid="two">confirm</button>
				<Dialog.Close tabindex={0} data-testid="three">x</Dialog.Close>
				{#if content === "autofocus"}
					<!-- svelte-ignore a11y_autofocus -->
					<input autofocus data-testid="input" />
				{/if}
			{:else if content === "radios"}
				<input type="radio" name="group" data-testid="radio-one" />
				<input type="radio" name="group" checked data-testid="radio-two" />
				<button tabindex="0" data-testid="after-radio">after</button>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div tabindex="0" data-testid="last">outside</div>
