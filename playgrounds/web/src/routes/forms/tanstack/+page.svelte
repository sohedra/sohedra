<!--
  The signup form on TanStack Form: each control binds to its TanStack field, and each Field.Root
  takes the field's state through `invalid`, `dirty` and `touched`, with the schema's message in a
  Field.Error that `match` shows. Errors show once a field is touched or the form was submitted.
-->
<script lang="ts">
	import { Checkbox } from "@sohedra/primitives-web/checkbox";
	import { Field } from "@sohedra/primitives-web/field";
	import { Switch } from "@sohedra/primitives-web/switch";
	import { createForm } from "@tanstack/svelte-form";
	import * as v from "valibot";

	import ContactRadioGroup from "#lib/contact-radio-group.svelte";
	import PlanSelect from "#lib/plan-select.svelte";
	import { type Contact, type Plan, type Signup, signupSchema } from "#lib/signup.js";

	let submitted: Signup | undefined = $state.raw();

	const form = createForm(() => ({
		defaultValues: {
			name: "",
			email: "",
			plan: null as Plan | null,
			terms: false,
			contact: "email" as Contact,
			newsletter: false,
		},
		validators: { onChange: signupSchema },
		onSubmit: ({ value }) => {
			submitted = v.parse(signupSchema, value);
		},
	}));

	const values = form.useSelector((state) => state.values);
	const attempts = form.useSelector((state) => state.submissionAttempts);

	/** What a field shows: its first message, once it was touched or the form was submitted. */
	function shown(meta: { errors: unknown[]; isTouched: boolean }): string | undefined {
		if (!meta.isTouched && attempts.current === 0) return undefined;
		const [error] = meta.errors;
		if (error === undefined || error === null) return undefined;
		return typeof error === "string" ? error : (error as { message: string }).message;
	}

	function fillSample() {
		form.setFieldValue("name", "Grace Hopper");
		form.setFieldValue("email", "grace@example.com");
		form.setFieldValue("plan", "enterprise");
		form.setFieldValue("terms", true);
		form.setFieldValue("contact", "phone");
		form.setFieldValue("newsletter", true);
	}
</script>

<svelte:head>
	<title>TanStack Form</title>
</svelte:head>

<h1>Sign up (TanStack Form)</h1>

<form
	class="form"
	aria-label="Sign up"
	novalidate
	onsubmit={(event) => {
		event.preventDefault();
		void form.handleSubmit();
	}}
>
	<form.Field name="name">
		{#snippet children(field)}
			{const error = $derived(shown(field.state.meta))}
			<Field.Root
				class="field"
				name={field.name}
				invalid={error !== undefined}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<Field.Label class="label">Name</Field.Label>
				<Field.Control
					class="input"
					autocomplete="name"
					required
					bind:value={() => field.state.value, (value) => field.handleChange(value ?? "")}
					onblur={field.handleBlur}
				/>
				<Field.Error class="error" data-testid="name-error" match={error !== undefined}>
					{error}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</form.Field>

	<form.Field name="email">
		{#snippet children(field)}
			{const error = $derived(shown(field.state.meta))}
			<Field.Root
				class="field"
				name={field.name}
				invalid={error !== undefined}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<Field.Label class="label">Email</Field.Label>
				<Field.Control
					class="input"
					type="email"
					autocomplete="email"
					required
					bind:value={() => field.state.value, (value) => field.handleChange(value ?? "")}
					onblur={field.handleBlur}
				/>
				<Field.Description class="description">We never share it.</Field.Description>
				<Field.Error class="error" data-testid="email-error" match={error !== undefined}>
					{error}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</form.Field>

	<form.Field name="plan">
		{#snippet children(field)}
			{const error = $derived(shown(field.state.meta))}
			<Field.Root
				class="field"
				name={field.name}
				invalid={error !== undefined}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<Field.Label class="label">Plan</Field.Label>
				<PlanSelect
					required
					bind:value={() => field.state.value, (value) => field.handleChange(value ?? null)}
					trigger={{ onblur: field.handleBlur }}
				/>
				<Field.Error class="error" data-testid="plan-error" match={error !== undefined}>
					{error}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</form.Field>

	<form.Field name="terms">
		{#snippet children(field)}
			{const error = $derived(shown(field.state.meta))}
			<Field.Root
				class="field"
				name={field.name}
				invalid={error !== undefined}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<Field.Label class="label">
					<Checkbox.Root
						class="checkbox"
						required
						bind:checked={() => field.state.value, (checked) => field.handleChange(checked)}
						onblur={field.handleBlur}
					>
						<Checkbox.Indicator class="checkbox-indicator" />
					</Checkbox.Root>
					I accept the terms
				</Field.Label>
				<Field.Error class="error" data-testid="terms-error" match={error !== undefined}>
					{error}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</form.Field>

	<form.Field name="contact">
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.name}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<ContactRadioGroup
					required
					bind:value={() => field.state.value, (value) => field.handleChange(value)}
					onfocusout={field.handleBlur}
				/>
			</Field.Root>
		{/snippet}
	</form.Field>

	<form.Field name="newsletter">
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.name}
				dirty={field.state.meta.isDirty}
				touched={field.state.meta.isTouched}
			>
				<Field.Label class="label">
					<Switch.Root
						class="switch"
						bind:checked={() => field.state.value, (checked) => field.handleChange(checked)}
						onblur={field.handleBlur}
					>
						<Switch.Thumb class="switch-thumb" />
					</Switch.Root>
					Send me the newsletter
				</Field.Label>
			</Field.Root>
		{/snippet}
	</form.Field>

	<div class="actions">
		<button type="submit">Sign up</button>
		<button type="button" onclick={() => form.reset()}>Reset</button>
		<button type="button" onclick={fillSample}>Fill in a sample</button>
	</div>
</form>

<h2>What TanStack Form holds</h2>
<output data-testid="values">{JSON.stringify(values.current)}</output>

{#if submitted}
	<h2>Signed up</h2>
	<output data-testid="result">{JSON.stringify(submitted)}</output>
{/if}
