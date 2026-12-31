<!--
  The signup form on Formisch and Valibot: the text fields spread Formisch's element props on
  Field.Control, the other controls bind to their field's input, and each Field.Root takes the
  field's state through `invalid`, `dirty` and `touched`, with its message in a Field.Error.
-->
<script lang="ts">
	import {
		createForm,
		Field as FormischField,
		Form as FormischForm,
		getInput,
		reset,
		setInput,
	} from "@formisch/svelte";
	import { Checkbox } from "@sohedra/primitives-web/checkbox";
	import { Field } from "@sohedra/primitives-web/field";
	import { Switch } from "@sohedra/primitives-web/switch";
	import * as v from "valibot";

	import ContactRadioGroup from "#lib/contact-radio-group.svelte";
	import PlanSelect from "#lib/plan-select.svelte";
	import { type Signup, signupSchema } from "#lib/signup.js";

	let submitted: Signup | undefined = $state.raw();

	const form = createForm({
		schema: signupSchema,
		initialInput: { name: "", email: "", terms: false, contact: "email", newsletter: false },
		validate: "submit",
		revalidate: "input",
	});

	function fillSample() {
		setInput(form, {
			input: {
				name: "Grace Hopper",
				email: "grace@example.com",
				plan: "enterprise",
				terms: true,
				contact: "phone",
				newsletter: true,
			},
		});
	}
</script>

<svelte:head>
	<title>Formisch</title>
</svelte:head>

<h1>Sign up (Formisch)</h1>

<FormischForm
	of={form}
	class="form"
	aria-label="Sign up"
	onsubmit={(output) => {
		submitted = v.parse(signupSchema, output);
	}}
>
	<FormischField of={form} path={["name"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				invalid={field.errors !== null}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<Field.Label class="label">Name</Field.Label>
				<Field.Control
					class="input"
					{...field.props}
					value={field.input ?? ""}
					autocomplete="name"
					required
				/>
				<Field.Error class="error" data-testid="name-error" match={field.errors !== null}>
					{field.errors?.[0]}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</FormischField>

	<FormischField of={form} path={["email"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				invalid={field.errors !== null}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<Field.Label class="label">Email</Field.Label>
				<Field.Control
					class="input"
					{...field.props}
					value={field.input ?? ""}
					type="email"
					autocomplete="email"
					required
				/>
				<Field.Description class="description">We never share it.</Field.Description>
				<Field.Error class="error" data-testid="email-error" match={field.errors !== null}>
					{field.errors?.[0]}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</FormischField>

	<FormischField of={form} path={["plan"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				invalid={field.errors !== null}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<Field.Label class="label">Plan</Field.Label>
				<PlanSelect
					required
					bind:value={() => field.input ?? null, (value) => field.onInput(value ?? undefined)}
					trigger={{ onblur: field.props.onblur }}
				/>
				<Field.Error class="error" data-testid="plan-error" match={field.errors !== null}>
					{field.errors?.[0]}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</FormischField>

	<FormischField of={form} path={["terms"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				invalid={field.errors !== null}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<Field.Label class="label">
					<Checkbox.Root
						class="checkbox"
						required
						bind:checked={() => field.input === true, (checked) => field.onInput(checked)}
						onblur={field.props.onblur}
					>
						<Checkbox.Indicator class="checkbox-indicator" />
					</Checkbox.Root>
					I accept the terms
				</Field.Label>
				<Field.Error class="error" data-testid="terms-error" match={field.errors !== null}>
					{field.errors?.[0]}
				</Field.Error>
			</Field.Root>
		{/snippet}
	</FormischField>

	<FormischField of={form} path={["contact"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<ContactRadioGroup
					required
					bind:value={() => field.input ?? "email", (value) => field.onInput(value)}
					onfocusout={field.props.onblur}
				/>
			</Field.Root>
		{/snippet}
	</FormischField>

	<FormischField of={form} path={["newsletter"]}>
		{#snippet children(field)}
			<Field.Root
				class="field"
				name={field.props.name}
				dirty={field.isDirty}
				touched={field.isTouched}
			>
				<Field.Label class="label">
					<Switch.Root
						class="switch"
						bind:checked={() => field.input === true, (checked) => field.onInput(checked)}
						onblur={field.props.onblur}
					>
						<Switch.Thumb class="switch-thumb" />
					</Switch.Root>
					Send me the newsletter
				</Field.Label>
			</Field.Root>
		{/snippet}
	</FormischField>

	<div class="actions">
		<button type="submit">Sign up</button>
		<button type="button" onclick={() => reset(form)}>Reset</button>
		<button type="button" onclick={fillSample}>Fill in a sample</button>
	</div>
</FormischForm>

<h2>What Formisch holds</h2>
<output data-testid="values">{JSON.stringify(getInput(form))}</output>

{#if submitted}
	<h2>Signed up</h2>
	<output data-testid="result">{JSON.stringify(submitted)}</output>
{/if}
