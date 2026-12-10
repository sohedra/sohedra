<!--
  The canonical Field in a Form, with a "Submit" and a "Reset" button: `form` goes to the Form, the
  rest to the field (field-demo.svelte). A submit that gets through is prevented, so the page never
  navigates, and reported through `onSubmit`.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Form, type FormProps } from "#lib/components/form/index.js";

	import FieldDemo from "./field-demo.svelte";

	let {
		form = {},
		onSubmit,
		...field
	}: ComponentProps<typeof FieldDemo> & {
		form?: FormProps;
		onSubmit?: (event: SubmitEvent) => void;
	} = $props();
</script>

<Form
	{...form}
	onsubmit={(event) => {
		event.preventDefault();
		onSubmit?.(event);
	}}
>
	<FieldDemo {...field} />
	<button type="submit">Submit</button>
	<button type="reset">Reset</button>
</Form>
