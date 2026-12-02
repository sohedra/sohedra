<!--
  The demo in a Field.Root, with the Field parts and forms each case asks for (see each prop).
  Every other prop goes to the demo.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";

	import OTPFieldDemo from "./otp-field-demo.svelte";

	let {
		field = {},
		fieldLabel,
		description,
		error = false,
		emailField = false,
		form,
		...demoProps
	}: {
		/** The Field.Root's props. */
		field?: Field.Root.Props;
		/** A Field.Label's text (test id `label`). */
		fieldLabel?: string;
		/** A Field.Description's text (test id `description`). */
		description?: string;
		/** Adds a Field.Error (test id `error`). */
		error?: boolean;
		/** Puts an always invalid Field named `email` before it. */
		emailField?: boolean;
		/** Wraps everything in Sohedra's Form, with these props. */
		form?: Record<string, unknown>;
	} & Record<string, unknown> = $props();
</script>

{#snippet fields()}
	{#if emailField}
		<Field.Root name="email" validate={() => "Required"}>
			<Field.Label>Email</Field.Label>
			<Field.Control />
			<Field.Error />
		</Field.Root>
	{/if}
	<Field.Root {...field}>
		{#if fieldLabel !== undefined}
			<Field.Label data-testid="label">{fieldLabel}</Field.Label>
		{/if}
		{#if description !== undefined}
			<Field.Description data-testid="description">{description}</Field.Description>
		{/if}
		<OTPFieldDemo {...demoProps} />
		{#if error}
			<Field.Error data-testid="error" />
		{/if}
	</Field.Root>
{/snippet}

{#if form}
	<Form {...form}>{@render fields()}</Form>
{:else}
	{@render fields()}
{/if}
