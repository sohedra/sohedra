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
	<Select.Item data-testid={id} value={name} label={name}>
		<Select.ItemText>{name}</Select.ItemText>
	</Select.Item>
{/snippet}

<Form {errors} onFormSubmit={save}>
	<AppField name="name" label="Name" validate={needed("Enter a name")}>
		<Input data-testid="name" bind:value={draft.name} defaultValue={record.name} />
	</AppField>
	<AppField name="plan" label="Plan" validate={needed("Choose a plan")}>
		<Select.Root bind:value={draft.plan} defaultValue={record.plan}>
			<Select.Trigger data-testid="plan"><Select.Value placeholder="Choose" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup>
						<Select.List>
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
			<Select.Trigger data-testid="labels"><Select.Value placeholder="Choose" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup>
						<Select.List>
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
			<Combobox.Chips>
				<Combobox.Value>
					{#snippet children(chosen: unknown)}
						{#each chosen as string[] as person (person)}
							<Combobox.Chip data-testid={`${person}-chip`}><text>{person}</text></Combobox.Chip>
						{/each}
					{/snippet}
				</Combobox.Value>
				<Combobox.Input data-testid="people" />
			</Combobox.Chips>
			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>
						<Combobox.List>
							<Combobox.Collection>
								{#snippet children(person: string)}
									<Combobox.Item data-testid={person} value={person}>
										<text>{person}</text>
									</Combobox.Item>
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
			<Autocomplete.Input data-testid="country" />
			<Autocomplete.Portal>
				<Autocomplete.Positioner>
					<Autocomplete.Popup>
						<Autocomplete.List>
							<Autocomplete.Collection>
								{#snippet children(country: string)}
									<Autocomplete.Item data-testid={country} value={country}>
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
			<NumberField.Input data-testid="seats" />
		</NumberField.Root>
	</AppField>
	<AppField name="budget" label="Budget" validate={needed("Set a budget")}>
		<Slider.Root bind:value={draft.budget} defaultValue={record.budget}>
			<Slider.Control data-testid="budget-control">
				<Slider.Track>
					<Slider.Thumb data-testid="budget"><text>o</text></Slider.Thumb>
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	</AppField>
	<AppField name="access" label="Access" validate={needed("Choose one")}>
		<RadioGroup bind:value={draft.access} defaultValue={record.access ?? undefined}>
			{#each ["Private", "Public"] as access (access)}
				<Field.Item>
					<Field.Label>
						<Radio.Root data-testid={access} value={access}><text>o</text></Radio.Root>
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
					<Field.Label>
						<Checkbox.Root data-testid={alert} value={alert}><text>o</text></Checkbox.Root>
						<text>{alert}</text>
					</Field.Label>
				</Field.Item>
			{/each}
		</CheckboxGroup>
	</AppField>
	<AppField name="code" label="Code" validate={needed("Enter the code")}>
		<OTPField.Root data-testid="code" length={4} bind:value={draft.code} defaultValue={record.code}>
			{#each { length: 4 }, slot (slot)}
				<OTPField.Input data-testid={`code-${slot}`} />
			{/each}
		</OTPField.Root>
	</AppField>
	<AppField name="secret" label="Secret" validate={needed("Enter a secret")}>
		<PasswordField.Root>
			<PasswordField.Input
				data-testid="secret"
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
		<Switch.Root data-testid="digest" bind:checked={draft.digest} defaultChecked={record.digest}>
			<text>o</text>
		</Switch.Root>
	</AppField>
	<AppField name="terms" label="Terms" validate={needed("Accept the terms")}>
		<Checkbox.Root data-testid="terms" bind:checked={draft.terms} defaultChecked={record.terms}>
			<text>o</text>
		</Checkbox.Root>
	</AppField>
	<Button data-testid="submit" type="submit" disabled={isSaving}><text>Save</text></Button>
	<Button data-testid="reset" type="reset"><text>Start over</text></Button>
</Form>
<Button data-testid="load" ontap={() => (draft = structuredClone(next))}><text>Load</text></Button>
