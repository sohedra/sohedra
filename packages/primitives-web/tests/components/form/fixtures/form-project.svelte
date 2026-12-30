<!--
  A project form as an app writes it: every control that holds a value, styled and wrapped by the app,
  and a date picker of its own, bound to one `draft`. `record` is what it starts from and goes back to,
  `answer` what the server says to a submit; `load()` puts another record in the draft.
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
		hours: number[];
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
	import { Autocomplete } from "#lib/components/autocomplete/index.js";
	import { CheckboxGroup } from "#lib/components/checkbox-group/index.js";
	import { Checkbox } from "#lib/components/checkbox/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { Form } from "#lib/components/form/index.js";
	import { Input } from "#lib/components/input/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";
	import { OTPField } from "#lib/components/otp-field/index.js";
	import { PasswordField } from "#lib/components/password-field/index.js";
	import { RadioGroup } from "#lib/components/radio-group/index.js";
	import { Radio } from "#lib/components/radio/index.js";
	import { Slider } from "#lib/components/slider/index.js";
	import { Switch } from "#lib/components/switch/index.js";

	import DatePicker from "./form-app-date.svelte";
	import AppField from "./form-app-field.svelte";
	import PeoplePicker from "./form-app-people.svelte";
	import AppSelect from "./form-app-select.svelte";

	let {
		record,
		onSave,
		answer = () => ({}),
	}: {
		record: Project;
		onSave: (values: Record<string, unknown>) => void;
		answer?: () => Record<string, string>;
	} = $props();

	// svelte-ignore state_referenced_locally
	let draft: Project = $state(structuredClone(record));
	let errors: Record<string, string> = $state.raw({});

	const PLANS = [
		{ value: "free", label: "Free", color: "gray" },
		{ value: "team", label: "Team", color: "teal" },
	];
	const LABELS = [
		{ value: "bug", label: "Bug", color: "red" },
		{ value: "docs", label: "Docs", color: "blue" },
	];

	export function load(next: Project) {
		draft = structuredClone(next);
	}

	async function save(values: Record<string, unknown>) {
		onSave(values);
		errors = {};
		await Promise.resolve();
		errors = answer();
	}

	const atLeastOne = (message: string) => (value: unknown) =>
		(value as unknown[]).length > 0 ? null : message;
	const above = (least: number, message: string) => (value: unknown) =>
		(value as number) > least ? null : message;
</script>

<Form {errors} onFormSubmit={save}>
	<AppField name="name" label="Name" help="Everyone sees it.">
		<Input class="input" required bind:value={draft.name} defaultValue={record.name} />
	</AppField>
	<AppField name="plan" label="Plan">
		<AppSelect
			options={PLANS}
			placeholder="Choose a plan"
			required
			bind:value={draft.plan}
			defaultValue={record.plan}
		/>
	</AppField>
	<AppField name="labels" label="Labels" validate={atLeastOne("Choose a label")}>
		<AppSelect
			multiple
			options={LABELS}
			placeholder="Choose labels"
			bind:value={() => [...draft.labels], (next) => (draft.labels = next)}
			defaultValue={record.labels}
		/>
	</AppField>
	<AppField name="people" label="People" validate={atLeastOne("Add someone")}>
		<PeoplePicker
			people={["Ada", "Grace", "Linus"]}
			bind:value={draft.people}
			defaultValue={record.people}
		/>
	</AppField>
	<AppField name="country" label="Country">
		<Autocomplete.Root
			items={["Norway", "Peru"]}
			required
			bind:value={draft.country}
			defaultValue={record.country}
		>
			<Autocomplete.Input class="input" />
			<Autocomplete.Portal>
				<Autocomplete.Positioner>
					<Autocomplete.Popup>
						<Autocomplete.List>
							<Autocomplete.Collection>
								{#snippet children(country: string)}
									<Autocomplete.Item value={country}>{country}</Autocomplete.Item>
								{/snippet}
							</Autocomplete.Collection>
						</Autocomplete.List>
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		</Autocomplete.Root>
	</AppField>
	<AppField name="seats" label="Seats">
		<NumberField.Root required bind:value={draft.seats} defaultValue={record.seats ?? undefined}>
			<NumberField.Group>
				<NumberField.Decrement>−</NumberField.Decrement>
				<NumberField.Input />
				<NumberField.Increment>+</NumberField.Increment>
			</NumberField.Group>
		</NumberField.Root>
	</AppField>
	<AppField name="budget" label="Budget" validate={above(0, "Set a budget")}>
		<Slider.Root bind:value={draft.budget} defaultValue={record.budget}>
			<Slider.Control class="slider">
				<Slider.Track>
					<Slider.Indicator />
					<Slider.Thumb class="thumb" />
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	</AppField>
	<AppField name="hours" label="Hours">
		<Slider.Root max={24} bind:value={draft.hours} defaultValue={record.hours}>
			<Slider.Control class="slider">
				<Slider.Track>
					<Slider.Indicator />
					<Slider.Thumb index={0} class="thumb" />
					<Slider.Thumb index={1} class="thumb" />
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	</AppField>
	<AppField name="access" label="Access">
		<RadioGroup required bind:value={draft.access} defaultValue={record.access ?? undefined}>
			{#each ["Private", "Public"] as access (access)}
				<Field.Item class="card">
					<Radio.Root class="box" value={access}><Radio.Indicator /></Radio.Root>
					<Field.Label>{access}</Field.Label>
				</Field.Item>
			{/each}
		</RadioGroup>
	</AppField>
	<AppField name="alerts" label="Alerts" validate={atLeastOne("Choose an alert")}>
		<CheckboxGroup bind:value={draft.alerts} defaultValue={record.alerts}>
			{#each ["Email", "Push"] as alert (alert)}
				<Field.Item class="card">
					<Checkbox.Root class="box" value={alert}
						><Checkbox.Indicator>✓</Checkbox.Indicator></Checkbox.Root
					>
					<Field.Label>{alert}</Field.Label>
				</Field.Item>
			{/each}
		</CheckboxGroup>
	</AppField>
	<AppField name="code" label="Code">
		<OTPField.Root length={4} required bind:value={draft.code} defaultValue={record.code}>
			{#each { length: 4 }, slot (slot)}<OTPField.Input class="slot" />{/each}
		</OTPField.Root>
	</AppField>
	<AppField name="secret" label="Secret">
		<PasswordField.Root>
			<PasswordField.Input
				class="input"
				required
				bind:value={draft.secret}
				defaultValue={record.secret}
			/>
			<PasswordField.Toggle>Show</PasswordField.Toggle>
		</PasswordField.Root>
	</AppField>
	<AppField name="due" label="Due" validate={(value) => (value ? null : "Pick a day")}>
		<DatePicker bind:value={draft.due} defaultValue={record.due} />
	</AppField>
	<AppField name="digest" label="Digest">
		<Switch.Root class="switch" bind:checked={draft.digest} defaultChecked={record.digest}>
			<Switch.Thumb />
		</Switch.Root>
	</AppField>
	<AppField name="terms" label="Terms">
		<Checkbox.Root class="box" required bind:checked={draft.terms} defaultChecked={record.terms}>
			<Checkbox.Indicator>✓</Checkbox.Indicator>
		</Checkbox.Root>
	</AppField>
	<button type="submit">Save</button>
	<button type="reset">Start over</button>
</Form>

<style>
	:global(.slider) {
		width: 200px;
		height: 20px;
	}
	:global(.thumb) {
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: #06f;
	}
	:global(.switch) {
		width: 36px;
		height: 20px;
		border-radius: 10px;
		background: #ccc;
	}
	:global(.box) {
		display: inline-block;
		width: 16px;
		height: 16px;
		border: 1px solid #888;
	}
	:global(.slot) {
		width: 28px;
	}
	:global(.card) {
		padding: 8px;
		border: 1px solid #ddd;
	}
</style>
