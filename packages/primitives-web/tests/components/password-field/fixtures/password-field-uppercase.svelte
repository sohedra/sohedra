<!--
  A PasswordField whose app stores the Input's value in upper case through a function binding,
  which the demo can't show; `onValueChange` sees each proposed value first.
-->
<script lang="ts">
	import { PasswordField } from "#lib/components/password-field/index.js";

	let { onValueChange }: { onValueChange?: (value: string) => void } = $props();

	let value = $state("");
</script>

<PasswordField.Root>
	<PasswordField.Input
		aria-label="Password"
		bind:value={() => value, (next) => (value = String(next ?? "").toUpperCase())}
		onValueChange={(next) => onValueChange?.(next)}
	/>
</PasswordField.Root>
