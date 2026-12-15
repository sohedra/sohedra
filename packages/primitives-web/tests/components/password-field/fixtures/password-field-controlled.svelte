<!--
  The demo with an app that holds the visibility through a function binding, which the demo can't
  show: it ignores the changes whose reason `declines` names ("all": every one). Other props go to
  the demo.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import type { PasswordField } from "#lib/components/password-field/index.js";

	import PasswordFieldDemo from "./password-field-demo.svelte";

	let {
		initial = false,
		declines = [],
		onRevealedChange: reported,
		...demoProps
	}: ComponentProps<typeof PasswordFieldDemo> & {
		/** The visibility the app holds at first. */
		initial?: boolean;
		/** The reasons whose change the app ignores, or every one. */
		declines?: "all" | readonly PasswordField.Root.ChangeEventReason[];
	} = $props();

	// svelte-ignore state_referenced_locally
	let revealed = $state(initial);
	let reason: PasswordField.Root.ChangeEventReason = "none";

	function onRevealedChange(next: boolean, details: PasswordField.Root.ChangeEventDetails) {
		reason = details.reason;
		reported?.(next, details);
	}

	function write(next: boolean) {
		if (declines === "all" || declines.includes(reason)) {
			return;
		}
		revealed = next;
	}
</script>

<PasswordFieldDemo {...demoProps} bind:revealed={() => revealed, write} {onRevealedChange} />
