<!--
  The demo in a native `<form>`, or beside the forms its Root's `form` prop points at (see each
  prop). Every other prop goes to the demo.
-->
<script lang="ts">
	import OTPFieldDemo from "./otp-field-demo.svelte";

	let {
		nativeForm,
		submitButton = false,
		externalForm,
		fakeForm = false,
		...demoProps
	}: {
		/** A native `<form>` around the demo, with these props. */
		nativeForm?: Record<string, unknown>;
		/** A Submit button in that form. */
		submitButton?: boolean;
		/** A `<form id="verification-form">` with a Submit button before the demo. */
		externalForm?: Record<string, unknown>;
		/** A `<div id="verification-form">` before the demo. */
		fakeForm?: boolean;
	} & Record<string, unknown> = $props();
</script>

{#if externalForm}
	<form id="verification-form" {...externalForm}>
		<button type="submit">Submit</button>
	</form>
{/if}
{#if fakeForm}
	<div id="verification-form"></div>
{/if}
{#if nativeForm}
	<form {...nativeForm}>
		<OTPFieldDemo {...demoProps} />
		{#if submitButton}
			<button type="submit">Submit</button>
		{/if}
	</form>
{:else}
	<OTPFieldDemo {...demoProps} />
{/if}
