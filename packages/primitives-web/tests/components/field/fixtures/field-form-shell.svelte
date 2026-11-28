<!--
  Sohedra's Form with a submit button. A submit that gets through is prevented, so the test page
  never navigates; `onSubmit` reports it.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Form } from "#lib/components/form/index.js";

	let {
		children,
		onSubmit,
		...rest
	}: Form.Props & { children: Snippet; onSubmit?: (event: SubmitEvent) => void } = $props();
</script>

<Form
	{...rest}
	onsubmit={(event) => {
		event.preventDefault();
		onSubmit?.(event);
	}}
>
	{@render children()}
	<button type="submit">submit</button>
</Form>
