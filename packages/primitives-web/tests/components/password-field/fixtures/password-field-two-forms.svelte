<!--
  Two forms (`#a`, `#b`) before the demo, whose input names its form through `form`, which the
  demo can't show; `lateForm` mounts a form `#late` after the field instead. Every other prop goes
  to the demo.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import PasswordFieldDemo from "./password-field-demo.svelte";

	let {
		form,
		lateForm,
		...demoProps
	}: ComponentProps<typeof PasswordFieldDemo> & {
		/** The `form` attribute of the input. */
		form?: string;
		/** `false` renders the field without `#late`; `true` mounts it after the field. */
		lateForm?: boolean;
	} = $props();

	const prevent = (event: SubmitEvent) => event.preventDefault();
</script>

{#if lateForm === undefined}
	<form id="a" onsubmit={prevent}></form>
	<form id="b" onsubmit={prevent}></form>
{/if}
<PasswordFieldDemo {...demoProps} input={{ ...demoProps.input, form }} />
{#if lateForm}
	<form id="late" onsubmit={prevent}></form>
{/if}
