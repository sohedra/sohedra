<!--
  A settings page as an app builds it on Sohedra's Form, filled with the saved settings: a name,
  switches in a fieldset, a CheckboxGroup with a parent checkbox, two Selects and a RadioGroup.
  Saving hands the app the Form's values.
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

	const channels = [
		{ name: "email", label: "Email notifications", checked: true },
		{ name: "push", label: "Push notifications", checked: false },
		{ name: "digest", label: "Weekly digest", checked: true },
	];
	const activities = [
		{ value: "mentions", label: "Mentions" },
		{ value: "comments", label: "Comments" },
		{ value: "followers", label: "New followers" },
	];
	const languages = [
		{ value: "en", label: "English" },
		{ value: "de", label: "Deutsch" },
		{ value: "fr", label: "Français" },
	];
	const startsOn = [
		{ value: "monday", label: "Monday" },
		{ value: "sunday", label: "Sunday" },
	];
	const themes = [
		{ value: "light", label: "Light" },
		{ value: "dark", label: "Dark" },
		{ value: "system", label: "System" },
	];

	let saved: Record<string, unknown> | undefined = $state.raw();
</script>

<svelte:head>
	<title>Settings</title>
</svelte:head>

<h1>Settings</h1>

{#snippet select(
	name: string,
	label: string,
	items: { value: string; label: string }[],
	defaultValue: string,
)}
	<Field.Root class="field" {name}>
		<Field.Label class="label">{label}</Field.Label>
		<Select.Root {items} {defaultValue}>
			<Select.Trigger class="select-trigger">
				<Select.Value />
				<Select.Icon>▾</Select.Icon>
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner sideOffset={4}>
					<Select.Popup class="select-popup">
						<Select.List>
							{#each items as item (item.value)}
								<Select.Item class="select-item" value={item.value}>
									<Select.ItemIndicator>✓</Select.ItemIndicator>
									<Select.ItemText>{item.label}</Select.ItemText>
								</Select.Item>
							{/each}
						</Select.List>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</Field.Root>
{/snippet}

<Form
	class="form"
	aria-label="Settings"
	onFormSubmit={(values) => {
		saved = values;
	}}
>
	<Field.Root class="field" name="displayName">
		<Field.Label class="label">Display name</Field.Label>
		<Input class="input" defaultValue="Ada" autocomplete="nickname" required />
		<Field.Description class="description">Shown on your profile.</Field.Description>
		<Field.Error class="error" />
	</Field.Root>

	<Fieldset.Root class="fieldset">
		<Fieldset.Legend class="legend">Notifications</Fieldset.Legend>
		{#each channels as channel (channel.name)}
			<Field.Root class="field" name={channel.name}>
				<Field.Label class="label">
					<Switch.Root class="switch" defaultChecked={channel.checked}>
						<Switch.Thumb class="switch-thumb" />
					</Switch.Root>
					{channel.label}
				</Field.Label>
			</Field.Root>
		{/each}
	</Fieldset.Root>

	<Field.Root class="field" name="activity">
		<Fieldset.Root class="fieldset">
			{#snippet render({ props, children })}
				<CheckboxGroup
					{...props}
					defaultValue={["mentions"]}
					allValues={activities.map((activity) => activity.value)}
				>
					{@render children?.()}
				</CheckboxGroup>
			{/snippet}
			<Fieldset.Legend class="legend">Notify me about</Fieldset.Legend>
			<Field.Item class="item">
				<Field.Label class="label">
					<Checkbox.Root class="checkbox" parent>
						<Checkbox.Indicator class="checkbox-indicator" />
					</Checkbox.Root>
					All activity
				</Field.Label>
			</Field.Item>
			{#each activities as activity (activity.value)}
				<Field.Item class="item">
					<Field.Label class="label">
						<Checkbox.Root class="checkbox" value={activity.value}>
							<Checkbox.Indicator class="checkbox-indicator" />
						</Checkbox.Root>
						{activity.label}
					</Field.Label>
				</Field.Item>
			{/each}
		</Fieldset.Root>
	</Field.Root>

	<Fieldset.Root class="fieldset">
		<Fieldset.Legend class="legend">Region</Fieldset.Legend>
		{@render select("language", "Language", languages, "en")}
		{@render select("weekStart", "Week starts on", startsOn, "monday")}
	</Fieldset.Root>

	<Field.Root class="field" name="theme">
		<Fieldset.Root class="fieldset">
			{#snippet render({ props, children })}
				<RadioGroup {...props} defaultValue="system">{@render children?.()}</RadioGroup>
			{/snippet}
			<Fieldset.Legend class="legend">Theme</Fieldset.Legend>
			{#each themes as theme (theme.value)}
				<Field.Item class="item">
					<Field.Label class="label">
						<Radio.Root class="radio" value={theme.value}>
							<Radio.Indicator class="radio-indicator" />
						</Radio.Root>
						{theme.label}
					</Field.Label>
				</Field.Item>
			{/each}
		</Fieldset.Root>
	</Field.Root>

	<div class="actions">
		<button type="submit">Save</button>
		<button type="reset">Discard changes</button>
	</div>
</Form>

{#if saved}
	<h2>Saved</h2>
	<output data-testid="result">{JSON.stringify(saved)}</output>
{/if}
