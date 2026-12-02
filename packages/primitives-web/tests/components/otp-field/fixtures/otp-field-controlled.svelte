<!--
  An OTPField whose app holds the value and declines the field's writes, which the demo can't
  show: a value the app accepts late (`acceptAfter` ms), sets itself (`apply`) or never takes.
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
		Record<string, unknown> & {
			/** The value the app holds at first. */
			initial?: string;
			/** The value an "Apply value" button sets. */
			apply?: string;
			/** The milliseconds after which the app accepts each proposed value. */
			acceptAfter?: number;
		} = $props();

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
