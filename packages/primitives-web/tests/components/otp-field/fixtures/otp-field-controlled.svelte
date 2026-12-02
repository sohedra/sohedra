<!--
  An OTPField whose value the app holds and the field only proposes to: a function binding that
  declines the field's writes, starting at `initial`. The demo's value follows the field, so it
  can't show a value the app accepts late or never. `apply` renders an "Apply value" button that
  sets the value, and `acceptAfter` sets each proposed value after that many milliseconds.
-->
<script lang="ts">
	import { OTPField } from "#lib/components/otp-field/index.js";
	import type { OTPFieldRootProps } from "#lib/components/otp-field/otp-field-types.js";

	let {
		initial = "",
		apply,
		acceptAfter,
		length = 6,
		onValueChange: proposed,
		...rootProps
	}: Partial<OTPFieldRootProps> &
		Record<string, unknown> & { initial?: string; apply?: string; acceptAfter?: number } = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(initial);

	function onValueChange(next: string, details: OTPField.Root.ChangeEventDetails) {
		proposed?.(next, details);
		if (acceptAfter !== undefined) {
			setTimeout(() => {
				value = next;
			}, acceptAfter);
		}
	}
</script>

<OTPField.Root {length} {...rootProps} bind:value={() => value, () => {}} {onValueChange}>
	{#each { length }, index (index)}
		<OTPField.Input />
	{/each}
</OTPField.Root>
{#if apply !== undefined}
	<button type="button" onclick={() => (value = apply)}>Apply value</button>
{/if}
