<!--
  The demo in a native `<form>` (`nativeForm`: its props, with a Submit button when `submitButton`);
  `externalForm` adds a `<form id="verification-form">` with a Submit button before it, and
  `fakeForm` a `<div id="verification-form">`, for the Root's `form` prop to point at. Every other
  prop goes to the demo.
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
		nativeForm?: Record<string, unknown>;
		submitButton?: boolean;
		externalForm?: Record<string, unknown>;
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
