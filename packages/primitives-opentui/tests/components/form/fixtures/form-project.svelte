<!--
  A project form as an app writes it: every control that holds a value and a date picker of its own,
  bound to one `draft`. `record` is what it starts from and goes back to, `answer` what the server says
  to a submit; the Load button puts `next` in the draft.
-->
<script lang="ts" module>
	export interface Project {
		name: string;
		plan: string | null;
		labels: string[];
		people: string[];
		country: string;
		seats: number | null;
		budget: number;
		access: string | null;
		alerts: string[];
		code: string;
		secret: string;
		due: string;
		digest: boolean;
		terms: boolean;
	}
</script>

<script lang="ts">
	import {
		Autocomplete,
		Button,
		Checkbox,
		CheckboxGroup,
		Combobox,
		Field,
		Form,
		Input,
		NumberField,
		OTPField,
		PasswordField,
		Radio,
		RadioGroup,
		Select,
		Slider,
		Switch,
	} from "../../../../src/index.js";
	import DatePicker from "./form-app-date.svelte";
	import AppField from "./form-app-field.svelte";

	let {
		record,
		onSave,
		next = record,
		isSaving = false,
		answer = () => ({}),
	}: {
		record: Project;
		next?: Project;
		/** Whether the submit button is off. */
		isSaving?: boolean;
		onSave: (values: object) => void;
		answer?: () => Record<string, string>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let draft: Project = $state(structuredClone(record));
	let errors: Record<string, string> = $state.raw({});

	async function save(values: object) {
		onSave(values);
		errors = {};
		await Promise.resolve();
		errors = answer();
	}

	const needed = (message: string) => (value: unknown) =>
		(Array.isArray(value) ? value.length : value) ? null : message;
</script>

{#snippet option(id: string, name: string)}
	<Select.Item {id} value={name} label={name}>
		<Select.ItemText>{name}</Select.ItemText>
	</Select.Item>
{/snippet}

<Form {errors} onFormSubmit={save}>
	<AppField name="name" label="Name" validate={needed("Enter a name")}>
		<Input id="name" width={20} bind:value={draft.name} defaultValue={record.name} />
	</AppField>
	<AppField name="plan" label="Plan" validate={needed("Choose a plan")}>
		<Select.Root bind:value={draft.plan} defaultValue={record.plan}>
			<Select.Trigger id="plan"><Select.Value placeholder="Choose" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup>
						<Select.List width={12}>
							{@render option("plan-free", "Free")}
							{@render option("plan-team", "Team")}
						</Select.List>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</AppField>
	<AppField name="labels" label="Labels" validate={needed("Choose a label")}>
		<Select.Root
			multiple
			bind:value={() => [...draft.labels], (next) => (draft.labels = next)}
			defaultValue={record.labels}
		>
			<Select.Trigger id="labels"><Select.Value placeholder="Choose" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup>
						<Select.List width={12}>
							{@render option("labels-bug", "Bug")}
							{@render option("labels-docs", "Docs")}
						</Select.List>
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</AppField>
	<AppField name="people" label="People" validate={needed("Add someone")}>
		<Combobox.Root
			multiple
			items={["Ada", "Grace", "Linus"]}
			bind:value={draft.people}
			defaultValue={record.people}
		>
			<Combobox.Chips flexDirection="row" gap={1}>
				<Combobox.Value>
					{#snippet children(chosen: unknown)}
						{#each chosen as string[] as person (person)}
							<Combobox.Chip id={`${person}-chip`}><text>{person}</text></Combobox.Chip>
						{/each}
					{/snippet}
				</Combobox.Value>
				<Combobox.Input id="people" width={12} />
			</Combobox.Chips>
			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>
						<Combobox.List width={12}>
							<Combobox.Collection>
								{#snippet children(person: string)}
									<Combobox.Item id={person} value={person}><text>{person}</text></Combobox.Item>
								{/snippet}
							</Combobox.Collection>
						</Combobox.List>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		</Combobox.Root>
	</AppField>
	<AppField name="country" label="Country" validate={needed("Choose a country")}>
		<Autocomplete.Root
			items={["Norway", "Peru"]}
			bind:value={draft.country}
			defaultValue={record.country}
		>
			<Autocomplete.Input id="country" width={12} />
			<Autocomplete.Portal>
				<Autocomplete.Positioner>
					<Autocomplete.Popup>
						<Autocomplete.List width={12}>
							<Autocomplete.Collection>
								{#snippet children(country: string)}
									<Autocomplete.Item id={country} value={country}>
										<text>{country}</text>
									</Autocomplete.Item>
								{/snippet}
							</Autocomplete.Collection>
						</Autocomplete.List>
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		</Autocomplete.Root>
	</AppField>
	<AppField name="seats" label="Seats" validate={needed("Enter a number")}>
		<NumberField.Root bind:value={draft.seats} defaultValue={record.seats ?? undefined}>
			<NumberField.Input id="seats" width={8} />
		</NumberField.Root>
	</AppField>
	<AppField name="budget" label="Budget" validate={needed("Set a budget")}>
		<Slider.Root bind:value={draft.budget} defaultValue={record.budget}>
			<Slider.Control id="budget-control" width={11} height={1}>
				<Slider.Track width="100%" height="100%">
					<Slider.Thumb id="budget" width={1} height={1}><text>o</text></Slider.Thumb>
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	</AppField>
	<AppField name="access" label="Access" validate={needed("Choose one")}>
		<RadioGroup bind:value={draft.access} defaultValue={record.access ?? undefined}>
			{#each ["Private", "Public"] as access (access)}
				<Field.Item>
					<Field.Label flexDirection="row" gap={1}>
						<Radio.Root id={access} value={access}><text>o</text></Radio.Root>
						<text>{access}</text>
					</Field.Label>
				</Field.Item>
			{/each}
		</RadioGroup>
	</AppField>
	<AppField name="alerts" label="Alerts" validate={needed("Choose an alert")}>
		<CheckboxGroup bind:value={draft.alerts} defaultValue={record.alerts}>
			{#each ["Email", "Push"] as alert (alert)}
				<Field.Item>
					<Field.Label flexDirection="row" gap={1}>
						<Checkbox.Root id={alert} value={alert}><text>o</text></Checkbox.Root>
						<text>{alert}</text>
					</Field.Label>
				</Field.Item>
			{/each}
		</CheckboxGroup>
	</AppField>
	<AppField name="code" label="Code" validate={needed("Enter the code")}>
		<OTPField.Root
			id="code"
			length={4}
			flexDirection="row"
			gap={1}
			bind:value={draft.code}
			defaultValue={record.code}
		>
			{#each { length: 4 }, slot (slot)}
				<OTPField.Input id={`code-${slot}`} minWidth={1} minHeight={1} />
			{/each}
		</OTPField.Root>
	</AppField>
	<AppField name="secret" label="Secret" validate={needed("Enter a secret")}>
		<PasswordField.Root>
			<PasswordField.Input
				id="secret"
				width={16}
				bind:value={draft.secret}
				defaultValue={record.secret}
			/>
			<PasswordField.Toggle><text>show</text></PasswordField.Toggle>
		</PasswordField.Root>
	</AppField>
	<AppField name="due" label="Due" validate={needed("Pick a day")}>
		<DatePicker bind:value={draft.due} defaultValue={record.due} />
	</AppField>
	<AppField name="digest" label="Digest">
		<Switch.Root id="digest" bind:checked={draft.digest} defaultChecked={record.digest}>
			<text>o</text>
		</Switch.Root>
	</AppField>
	<AppField name="terms" label="Terms" validate={needed("Accept the terms")}>
		<Checkbox.Root id="terms" bind:checked={draft.terms} defaultChecked={record.terms}>
			<text>o</text>
		</Checkbox.Root>
	</AppField>
	<Button id="submit" type="submit" disabled={isSaving}><text>Save</text></Button>
	<Button id="reset" type="reset"><text>Start over</text></Button>
</Form>
<Button id="load" onPress={() => (draft = structuredClone(next))}><text>Load</text></Button>
