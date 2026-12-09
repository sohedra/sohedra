<!--
  A disabled combobox the app enables with a button, then focuses the input from its own effect in
  the same update, reporting what the input and the trigger looked like there. The tree can't run
  an effect of the app's.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		onEnabled,
	}: {
		/** What the input and the trigger looked like in that effect. */
		onEnabled: (state: { input: boolean; trigger: boolean }) => void;
	} = $props();

	let disabled = $state(true);
	let input: HTMLInputElement | null = $state(null);
	let trigger: HTMLButtonElement | null = $state(null);

	function report() {
		if (!disabled && input && trigger) {
			onEnabled({ input: input.disabled, trigger: trigger.disabled });
			input.focus();
		}
	}

	// The app focuses the input in the update that enables the combobox.
	$effect(() => {
		report();
	});
</script>

<button type="button" onclick={() => (disabled = false)}>enable</button>
<Combobox.Root {disabled}>
	<Combobox.Input bind:ref={input} />
	<Combobox.Trigger bind:ref={trigger}>Open</Combobox.Trigger>
</Combobox.Root>
