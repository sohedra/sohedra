<!--
  A Form with a required "Email" whose `<form>` gets a `use:enhance`-style submit listener, through
  `{@attach}` or a `use:` action in the `render` snippet, which the demo has no place for.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	let {
		mode = "attach",
		onEnhancedSubmit,
		onFormSubmit,
	}: {
		mode?: "attach" | "action";
		onEnhancedSubmit: (event: SubmitEvent) => void;
		onFormSubmit?: Form.Props["onFormSubmit"];
	} = $props();

	// Records the submit and prevents it, as `use:enhance` does before it posts.
	const listener = (event: SubmitEvent) => {
		onEnhancedSubmit(event);
		event.preventDefault();
	};

	const enhance: Attachment<HTMLFormElement> = (form) => {
		form.addEventListener("submit", listener);
		return () => form.removeEventListener("submit", listener);
	};

	function enhanceAction(form: HTMLFormElement) {
		form.addEventListener("submit", listener);
		return { destroy: () => form.removeEventListener("submit", listener) };
	}
</script>

<Form {onFormSubmit}>
	{#snippet render({ props, children })}
		{#if mode === "attach"}
			<form {@attach enhance} {...props}>{@render children?.()}</form>
		{:else}
			<!-- svelte-ignore action_deprecated (SvelteKit's `use:enhance` is one) -->
			<form use:enhanceAction {...props}>{@render children?.()}</form>
		{/if}
	{/snippet}
	<Field.Root name="email">
		<Field.Label>Email</Field.Label>
		<Field.Control type="email" required />
		<Field.Error data-testid="error" />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
