<!--
  The demo in a Field.Root (`field`: its props), with a Field.Label (`fieldLabel`, test id `label`),
  a Field.Description (`description`, test id `description`) and a Field.Error (`error`, test id
  `error`); `emailField` puts an always invalid Field named `email` before it, and `form` wraps
  everything in Sohedra's Form (these props). Every other prop goes to the demo.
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
		field?: Field.Root.Props;
		fieldLabel?: string;
		description?: string;
		error?: boolean;
		emailField?: boolean;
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
