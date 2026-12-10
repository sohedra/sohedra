<!--
  A checkbox in a Field.Root named `test-checkbox` in Sohedra's Form, for Enter submission, which
  needs submit buttons the demo doesn't render. Every submit is prevented and reported (`onSubmit`).
-->
<script lang="ts">
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import type { CheckboxRootProps } from "#lib/components/checkbox/checkbox-types.js";
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	let {
		buttons = "submit",
		external = false,
		renderButton = false,
		onSubmit,
		onSubmitClick,
		onFormKeydown,
		...rest
	}: {
		/** One Submit button (its clicks reach `onSubmitClick`), none, or a disabled one first. */
		buttons?: "submit" | "none" | "disabled-first";
		/** Renders the checkbox before the form, with `form="external-form"`. */
		external?: boolean;
		/** Renders the checkbox as a native `<button>` (pass `nativeButton` too). */
		renderButton?: boolean;
		onSubmit?: (event: SubmitEvent) => void;
		onSubmitClick?: (event: MouseEvent) => void;
		onFormKeydown?: (event: KeyboardEvent) => void;
	} & CheckboxRootProps = $props();

	function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit?.(event);
	}
</script>

{#snippet checkbox()}
	{#if renderButton}
		<CheckboxRoot {...rest}>
			{#snippet render({ props })}
				<button {...props}></button>
			{/snippet}
		</CheckboxRoot>
	{:else}
		<CheckboxRoot {...rest} />
	{/if}
{/snippet}

{#snippet submitButtons()}
	{#if buttons === "submit"}
		<button id="submit-button" type="submit" onclick={onSubmitClick}>Submit</button>
	{:else if buttons === "disabled-first"}
		<button type="submit" disabled>Disabled</button>
		<button type="submit">Enabled</button>
	{/if}
{/snippet}

{#if external}
	<CheckboxRoot name="test-checkbox" form="external-form" {...rest} />
	<form id="external-form" onsubmit={handleSubmit}>
		{@render submitButtons()}
	</form>
{:else}
	<Form onsubmit={handleSubmit} onkeydown={onFormKeydown}>
		<Field.Root name="test-checkbox">
			{@render checkbox()}
		</Field.Root>
		{@render submitButtons()}
	</Form>
{/if}
