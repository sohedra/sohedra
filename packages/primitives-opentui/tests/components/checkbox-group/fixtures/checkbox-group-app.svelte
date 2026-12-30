<!-- Toppings to choose in a form, with a checkbox for all of them when `all` is given. -->
<script lang="ts" module>
	import type { CheckboxRootProps } from "../../../../src/index.js";

	export interface Topping extends Partial<CheckboxRootProps> {
		/** What it is called, its id, and its value unless it has a name alone. */
		label: string;
	}
</script>

<script lang="ts">
	import {
		Checkbox,
		CheckboxGroup,
		Field,
		Form,
		type CheckboxGroupProps,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		form = {},
		field = { name: "toppings" },
		group = {},
		all,
		toppings = [{ label: "ham" }, { label: "olives" }, { label: "corn" }],
		value = $bindable(),
		mounted = true,
		labelled = true,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		field?: Partial<FieldRootProps>;
		group?: Partial<CheckboxGroupProps>;
		/** The checkbox for all of them. */
		all?: Partial<CheckboxRootProps>;
		toppings?: Topping[];
		value?: string[];
		/** Whether the checkboxes are there. */
		mounted?: boolean;
		/** Whether each checkbox has a label of its own. */
		labelled?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	export const reset = () => actions?.reset();
	/** The value the app holds now. */
	export const heldValue = () => value;
	/** Adds `topping` to the app's own list in place. */
	export const push = (topping: string) => void value?.push(topping);
</script>

{#snippet box({ label, ...own }: Topping)}
	<Checkbox.Root id={label} value={own.name === undefined ? label : undefined} {...own}>
		{#snippet children({ state })}
			<text id={`${label} mark`}>{state.checked ? "x" : "o"}{state.disabled ? "!" : ""}</text>
		{/snippet}
	</Checkbox.Root>
{/snippet}

<Form
	bind:this={actions}
	{...form}
	onFormSubmit={(values) => void log.push(`submit:${JSON.stringify(values)}`)}
>
	<Field.Root {...field}>
		{#snippet children({ state }: { state: FieldRootState })}
			<Field.Label id="label"><text>Toppings</text></Field.Label>
			<CheckboxGroup
				bind:value
				allValues={all && toppings.map(({ label }) => label)}
				{...group}
				onValueChange={(next, details) => {
					log.push(`${next.join("+") || "nothing"}:${details.reason}`);
					group.onValueChange?.(next, details);
				}}
			>
				{#if all}
					<Checkbox.Root parent id="all" {...all}>
						{#snippet children({ state })}
							<text>{state.indeterminate ? "some" : state.checked ? "all" : "none"}</text>
						{/snippet}
					</Checkbox.Root>
				{/if}
				{#if mounted}
					{#each toppings as topping (topping.label)}
						{#if labelled}
							<Field.Item>
								<Field.Label id={`${topping.label} label`} flexDirection="row" gap={1}>
									{@render box(topping)}
									<text>{topping.label}</text>
								</Field.Label>
							</Field.Item>
						{:else}
							{@render box(topping)}
						{/if}
					{/each}
				{/if}
			</CheckboxGroup>
			<Field.Error id="missing" match="valueMissing">Needed</Field.Error>
			<Field.Error id="error" match="customError" />
			<text id="field says">{stateWords(state)}</text>
		{/snippet}
	</Field.Root>
</Form>
<input id="elsewhere" width={10} />
