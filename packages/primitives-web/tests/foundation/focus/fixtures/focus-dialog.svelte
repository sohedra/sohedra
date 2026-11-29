<!--
  The original focus manager tests' `App` and `RadioApp` on a Dialog: a trigger (`reference`),
  the popup (`floating`) and a tabbable `last` element after them. `content` picks the popup's
  children: `app` is buttons one, two and three (a Dialog.Close, the original's button that
  closes), `autofocus` adds an `autofocus` input after them, `radios` is a named radio group with
  a checked second radio, and `empty` renders nothing. `open` is bindable.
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
				<button data-testid="one">close</button>
				<button data-testid="two">confirm</button>
				<Dialog.Close data-testid="three">x</Dialog.Close>
				{#if content === "autofocus"}
					<!-- svelte-ignore a11y_autofocus -->
					<input autofocus data-testid="input" />
				{/if}
			{:else if content === "radios"}
				<input type="radio" name="group" data-testid="radio-one" />
				<input type="radio" name="group" checked data-testid="radio-two" />
				<button data-testid="after-radio">after</button>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div tabindex="0" data-testid="last">outside</div>
