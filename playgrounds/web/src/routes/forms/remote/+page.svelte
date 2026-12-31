<!--
  The signup form on a SvelteKit remote form(): the remote form spreads on Sohedra's Form, each
  Field.Root takes its field's name, the text fields spread SvelteKit's attributes, the other
  controls bind to their field's value, and the server's issues come back as the Form's `errors`.
  `?validate=server` leaves out the browser's constraints, so every error comes from the server.
-->
<script lang="ts">
	import { page } from "$app/state";
	import { Checkbox } from "@sohedra/primitives-web/checkbox";
	import { Field } from "@sohedra/primitives-web/field";
	import { Form } from "@sohedra/primitives-web/form";
	import { Switch } from "@sohedra/primitives-web/switch";

	import ContactRadioGroup from "#lib/contact-radio-group.svelte";
	import PlanSelect from "#lib/plan-select.svelte";

	import { signup } from "./signup.remote.js";

	const { fields } = signup;

	const constraints = $derived(page.url.searchParams.get("validate") !== "server");

	// The attributes SvelteKit names each field by; their getters read the field's current state.
	const name = fields.name.as("text");
	const email = fields.email.as("email");
	const plan = fields.plan.as("select");
	const terms = fields.terms.as("checkbox");
	const contact = fields.contact.as("radio", "email");
	const newsletter = fields.newsletter.as("checkbox");

	const named = [
		[name.name, fields.name],
		[email.name, fields.email],
		[plan.name, fields.plan],
		[terms.name, fields.terms],
		[contact.name, fields.contact],
		[newsletter.name, fields.newsletter],
	] as const;

	// The server's issues, keyed by the field names the Form's `errors` matches on.
	const errors = $derived(
		Object.fromEntries(
			named.flatMap(([key, field]) => {
				const issues = field.issues();
				return issues ? [[key, issues.map((issue) => issue.message)]] : [];
			}),
		),
	);

	function fillSample() {
		fields.set({
			name: "Grace Hopper",
			email: "grace@example.com",
			plan: "enterprise",
			terms: true,
			contact: "phone",
			newsletter: true,
		});
	}
</script>

<svelte:head>
	<title>Remote form</title>
</svelte:head>

<h1>Sign up (remote functions)</h1>

<Form {...signup} {errors} class="form" aria-label="Sign up">
	<Field.Root class="field" name={name.name}>
		<Field.Label class="label">Name</Field.Label>
		<Field.Control
			class="input"
			{...name}
			autocomplete="name"
			required={constraints}
			minlength={constraints ? 3 : undefined}
		/>
		<Field.Error class="error" data-testid="name-error" />
	</Field.Root>

	<Field.Root class="field" name={email.name}>
		<Field.Label class="label">Email</Field.Label>
		<Field.Control class="input" {...email} autocomplete="email" required={constraints} />
		<Field.Description class="description">We never share it.</Field.Description>
		<Field.Error class="error" data-testid="email-error" />
	</Field.Root>

	<Field.Root class="field" name={plan.name}>
		<Field.Label class="label">Plan</Field.Label>
		<PlanSelect
			bind:value={() => fields.plan.value() || null, (value) => fields.plan.set(value ?? undefined)}
			required={constraints}
		/>
		<Field.Error class="error" data-testid="plan-error" />
	</Field.Root>

	<Field.Root class="field" name={terms.name}>
		<Field.Label class="label">
			<Checkbox.Root
				class="checkbox"
				bind:checked={() => fields.terms.value() ?? false, (checked) => fields.terms.set(checked)}
				required={constraints}
			>
				<Checkbox.Indicator class="checkbox-indicator" />
			</Checkbox.Root>
			I accept the terms
		</Field.Label>
		<Field.Error class="error" data-testid="terms-error" />
	</Field.Root>

	<Field.Root class="field" name={contact.name}>
		<ContactRadioGroup
			bind:value={() => fields.contact.value() ?? "email", (value) => fields.contact.set(value)}
			defaultValue="email"
			required={constraints}
		/>
		<Field.Error class="error" data-testid="contact-error" />
	</Field.Root>

	<Field.Root class="field" name={newsletter.name}>
		<Field.Label class="label">
			<Switch.Root
				class="switch"
				bind:checked={
					() => fields.newsletter.value() ?? false, (checked) => fields.newsletter.set(checked)
				}
			>
				<Switch.Thumb class="switch-thumb" />
			</Switch.Root>
			Send me the newsletter
		</Field.Label>
	</Field.Root>

	<div class="actions">
		<button type="submit">Sign up</button>
		<button type="reset">Reset</button>
		<button type="button" onclick={fillSample}>Fill in a sample</button>
	</div>
</Form>

<h2>What SvelteKit holds</h2>
<output data-testid="values">{JSON.stringify(fields.value() ?? {})}</output>

{#if signup.result}
	<h2>Signed up</h2>
	<output data-testid="result">{JSON.stringify(signup.result.submitted)}</output>
{/if}
