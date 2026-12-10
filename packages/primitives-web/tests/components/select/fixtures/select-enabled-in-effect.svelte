<!--
  A disabled select the app enables with a button, then focuses from its own `$effect` in the same
  update, reporting what the trigger looked like there. The demo can't run an effect of the app's.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let {
		onEnabled,
	}: {
		/** What the trigger looked like in the app's effect that runs once it is enabled. */
		onEnabled: (trigger: { disabled: boolean; tabIndex: number }) => void;
	} = $props();

	let disabled = $state(true);
	let trigger: HTMLButtonElement | null = $state(null);

	// The app focuses the trigger in the update that enables the select.
	$effect(() => {
		if (!disabled && trigger) {
			onEnabled({ disabled: trigger.disabled, tabIndex: trigger.tabIndex });
			trigger.focus();
		}
	});
</script>

<button type="button" onclick={() => (disabled = false)}>enable</button>
<Select.Root {disabled}>
	<Select.Trigger bind:ref={trigger}><Select.Value placeholder="Pick a fruit" /></Select.Trigger>
</Select.Root>
