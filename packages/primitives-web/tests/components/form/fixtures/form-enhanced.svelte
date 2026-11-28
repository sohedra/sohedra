<!--
  A Form whose rendered `<form>` gets a bubbling `submit` listener the way SvelteKit's
  `use:enhance` adds one: through `{@attach}` or a `use:` action on the element of the `render`
  snippet. The listener records the submit and prevents it, as `use:enhance` does before it posts.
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
			<form use:enhanceAction {...props}>{@render children?.()}</form>
		{/if}
	{/snippet}
	<Field.Root name="email">
		<Field.Control data-testid="email" type="email" required />
		<Field.Error data-testid="error" />
	</Field.Root>
	<button type="submit">Submit</button>
</Form>
