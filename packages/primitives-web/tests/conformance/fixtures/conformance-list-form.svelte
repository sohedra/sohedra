<!--
  A list popup's fixture in a form with a submit button: with one, Enter in a text field submits the
  form, so a list that let its keys through would submit it. A submit is prevented and reported.
-->
<script lang="ts">
	import type { Component } from "svelte";

	let {
		demo: Demo,
		demoProps,
		onsubmit,
	}: {
		// oxlint-disable-next-line typescript/no-explicit-any -- each list's fixture has its own props
		demo: Component<any>;
		demoProps: Record<string, unknown>;
		onsubmit: () => void;
	} = $props();
</script>

<form
	onsubmit={(event) => {
		event.preventDefault();
		onsubmit();
	}}
>
	<Demo {...demoProps} />
	<button type="submit">Submit</button>
</form>
