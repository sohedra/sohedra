<!--
  A Field.Error toggled by a button, with the test's CSS injected.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let {
		css,
		initial = false,
		ontransitionend,
	}: {
		css: string;
		/** Whether the error is shown at first. */
		initial?: boolean;
		ontransitionend?: (event: TransitionEvent) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let showError = $state(initial);

	function attachStyle(node: HTMLElement) {
		const style = document.createElement("style");
		style.textContent = css;
		node.append(style);
		return () => style.remove();
	}
</script>

<div {@attach attachStyle}>
	<button type="button" onclick={() => (showError = true)}>Show</button>
	<button type="button" onclick={() => (showError = false)}>Hide</button>
	<Field.Root>
		<Field.Control required />
		<Field.Error
			class="animation-test-error"
			data-testid="error"
			match={showError}
			{ontransitionend}
		>
			Message
		</Field.Error>
	</Field.Root>
</div>
