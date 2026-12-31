<!--
  An account signup page as an app builds it on Sohedra's Form: text inputs with the browser's
  constraints, a Select, a RadioGroup and a CheckboxGroup in fieldsets, a Switch and the terms. The
  Form validates every field on submit and hands the app its values.
-->
<script lang="ts">
	import { Checkbox } from "@sohedra/primitives-web/checkbox";
	import { CheckboxGroup } from "@sohedra/primitives-web/checkbox-group";
	import { Field } from "@sohedra/primitives-web/field";
	import { Fieldset } from "@sohedra/primitives-web/fieldset";
	import { Form } from "@sohedra/primitives-web/form";
	import { Input } from "@sohedra/primitives-web/input";
	import { Radio } from "@sohedra/primitives-web/radio";
	import { RadioGroup } from "@sohedra/primitives-web/radio-group";
	import { Select } from "@sohedra/primitives-web/select";
	import { Switch } from "@sohedra/primitives-web/switch";

	const countries = [
		{ value: "us", label: "United States" },
		{ value: "de", label: "Germany" },
		{ value: "tr", label: "Türkiye" },
	];
	const accountTypes = [
		{ value: "personal", label: "Personal" },
		{ value: "business", label: "Business" },
	];
	const interests = [
		{ value: "design", label: "Design" },
		{ value: "engineering", label: "Engineering" },
		{ value: "product", label: "Product" },
	];

	let created: Record<string, unknown> | undefined = $state.raw();
</script>

<svelte:head>
	<title>Create your account</title>
</svelte:head>

<h1>Create your account</h1>

<Form
	class="form"
	aria-label="Create your account"
	onFormSubmit={(values) => {
		created = values;
	}}
>
	<Fieldset.Root class="fieldset">
		<Fieldset.Legend class="legend">Account</Fieldset.Legend>
		<Field.Root class="field" name="fullName">
			<Field.Label class="label">Full name</Field.Label>
			<Input class="input" autocomplete="name" required minlength={2} />
			<Field.Error class="error" />
		</Field.Root>
		<Field.Root class="field" name="email">
			<Field.Label class="label">Email</Field.Label>
			<Input class="input" type="email" autocomplete="email" required />
			<Field.Error class="error" />
		</Field.Root>
		<Field.Root class="field" name="password">
			<Field.Label class="label">Password</Field.Label>
			<Input class="input" type="password" autocomplete="new-password" required minlength={8} />
			<Field.Description class="description">At least 8 characters.</Field.Description>
			<Field.Error class="error" />
		</Field.Root>
	</Fieldset.Root>

	<Fieldset.Root class="fieldset">
		<Fieldset.Legend class="legend">Profile</Fieldset.Legend>
		<Field.Root class="field" name="country">
			<Field.Label class="label">Country</Field.Label>
			<Select.Root items={countries} required autoComplete="country">
				<Select.Trigger class="select-trigger">
					<Select.Value placeholder="Choose a country" />
					<Select.Icon>▾</Select.Icon>
				</Select.Trigger>
				<Select.Portal>
					<Select.Positioner sideOffset={4}>
						<Select.Popup class="select-popup">
							<Select.List>
								{#each countries as country (country.value)}
									<Select.Item class="select-item" value={country.value}>
										<Select.ItemIndicator>✓</Select.ItemIndicator>
										<Select.ItemText>{country.label}</Select.ItemText>
									</Select.Item>
								{/each}
							</Select.List>
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
			<Field.Error class="error" />
		</Field.Root>

		<Field.Root class="field" name="accountType">
			<Fieldset.Root class="fieldset">
				{#snippet render({ props, children })}
					<RadioGroup {...props} defaultValue="personal">{@render children?.()}</RadioGroup>
				{/snippet}
				<Fieldset.Legend class="legend">Account type</Fieldset.Legend>
				{#each accountTypes as type (type.value)}
					<Field.Item class="item">
						<Field.Label class="label">
							<Radio.Root class="radio" value={type.value}>
								<Radio.Indicator class="radio-indicator" />
							</Radio.Root>
							{type.label}
						</Field.Label>
					</Field.Item>
				{/each}
			</Fieldset.Root>
		</Field.Root>

		<Field.Root class="field" name="interests">
			<Fieldset.Root class="fieldset">
				{#snippet render({ props, children })}
					<CheckboxGroup {...props} defaultValue={[]}>{@render children?.()}</CheckboxGroup>
				{/snippet}
				<Fieldset.Legend class="legend">Interests</Fieldset.Legend>
				{#each interests as interest (interest.value)}
					<Field.Item class="item">
						<Field.Label class="label">
							<Checkbox.Root class="checkbox" value={interest.value}>
								<Checkbox.Indicator class="checkbox-indicator" />
							</Checkbox.Root>
							{interest.label}
						</Field.Label>
					</Field.Item>
				{/each}
			</Fieldset.Root>
		</Field.Root>

		<Field.Root class="field" name="updates">
			<Field.Label class="label">
				<Switch.Root class="switch"><Switch.Thumb class="switch-thumb" /></Switch.Root>
				Email me product updates
			</Field.Label>
		</Field.Root>
	</Fieldset.Root>

	<Field.Root class="field" name="terms">
		<Field.Label class="label">
			<Checkbox.Root class="checkbox" required>
				<Checkbox.Indicator class="checkbox-indicator" />
			</Checkbox.Root>
			I agree to the terms of service
		</Field.Label>
		<Field.Error class="error" />
	</Field.Root>

	<button type="submit">Create account</button>
</Form>

{#if created}
	<h2>Account created</h2>
	<output data-testid="result">{JSON.stringify(created)}</output>
{/if}
