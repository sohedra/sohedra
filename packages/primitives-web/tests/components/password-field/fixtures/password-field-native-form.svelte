<!--
  The demo, or the app-held one (`controlled`), in a plain `<form>`, which the demo can't show: a
  submit is prevented unless the form submits into an iframe (`iframe`), and a "Sign in" button
  submits it the way `submitWith` says. Every other prop goes to the demo.
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import PasswordFieldControlled from "./password-field-controlled.svelte";
	import PasswordFieldDemo from "./password-field-demo.svelte";

	let {
		controlled,
		onSubmit,
		onReset,
		iframe = false,
		submitWith,
		countSubmits = false,
		submitOnTogglePress = false,
		...demoProps
	}: ComponentProps<typeof PasswordFieldDemo> & {
		/** Renders the app-held field with these props instead of the demo. */
		controlled?: ComponentProps<typeof PasswordFieldControlled>;
		/** The form's `submit` handler, after the default is prevented (unless `iframe`). */
		onSubmit?: (event: SubmitEvent) => void;
		/** The form's `reset` handler. */
		onReset?: (event: Event) => void;
		/** Submits into an iframe, which builds the form data without leaving the page. */
		iframe?: boolean;
		/** A "Sign in" submit button, or a button that calls `requestSubmit()` or `submit()`. */
		submitWith?: "button" | "request-submit" | "submit-method";
		/** Counts the submits in an `<output>`, an update while the form submits. */
		countSubmits?: boolean;
		/** Submits the form from a click on the toggle, as a wrapper's handler does. */
		submitOnTogglePress?: boolean;
	} = $props();

	let form: HTMLFormElement | undefined = $state();
	let submits = $state(0);

	function handleSubmit(event: SubmitEvent) {
		if (!iframe) {
			event.preventDefault();
		}
		if (countSubmits) {
			submits += 1;
		}
		onSubmit?.(event);
	}

	function submitFromToggle(event: MouseEvent) {
		if (event.target instanceof Element && event.target.closest("button[aria-pressed]")) {
			form?.requestSubmit();
		}
	}
</script>

{#if iframe}
	<iframe name="submit-target" title="submit target"></iframe>
{/if}
<form
	bind:this={form}
	action={iframe ? "about:blank" : undefined}
	target={iframe ? "submit-target" : undefined}
	onsubmit={handleSubmit}
	onreset={onReset}
>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div onclick={submitOnTogglePress ? submitFromToggle : undefined}>
		{#if controlled}
			<PasswordFieldControlled {...demoProps} {...controlled} />
		{:else}
			<PasswordFieldDemo {...demoProps} />
		{/if}
	</div>
	{#if countSubmits}
		<output>{submits}</output>
	{/if}
	{#if submitWith === "button"}
		<button type="submit">Sign in</button>
	{:else if submitWith}
		<button
			type="button"
			onclick={() => (submitWith === "submit-method" ? form?.submit() : form?.requestSubmit())}
		>
			Sign in
		</button>
	{/if}
</form>
