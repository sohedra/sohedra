<!-- A form with one checkbox in the app's own look: a mark in brackets, and its label. -->
<script lang="ts">
	import {
		Button,
		Checkbox,
		Field,
		Form,
		type CheckboxIndicatorProps,
		type CheckboxRootProps,
		type CheckboxRootState,
		type FieldRootProps,
		type FormActions,
		type FormProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		form = {},
		field = { name: "terms" },
		item = {},
		root = {},
		indicator = {},
		checked = $bindable(),
		mounted = true,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		field?: Partial<FieldRootProps>;
		item?: { disabled?: boolean };
		root?: Partial<CheckboxRootProps>;
		indicator?: Partial<CheckboxIndicatorProps>;
		checked?: boolean;
		mounted?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	export const reset = () => actions?.reset();
	/** The state the app holds now. */
	export const heldChecked = () => checked;

	const markOf = (state: CheckboxRootState) =>
		state.indeterminate ? "mixed" : state.checked ? "on" : "off";
	const words = (state: CheckboxRootState) =>
		[markOf(state), state.readOnly && "read-only", state.required && "required", stateWords(state)]
			.filter(Boolean)
			.join(" ");
</script>

<Form
	bind:this={actions}
	{...form}
	onFormSubmit={(values) => void log.push(`submit:${JSON.stringify(values)}`)}
>
	<Field.Root {...field}>
		{#snippet children({ state })}
			<Field.Item {...item}>
				<Field.Label id="label" flexDirection="row" gap={1}>
					{#if mounted}
						<Checkbox.Root
							id="checkbox"
							flexDirection="row"
							bind:checked
							{...root}
							onCheckedChange={(next, details) => {
								log.push(`${next}:${details.reason}`);
								root.onCheckedChange?.(next, details);
							}}
						>
							{#snippet children({ state })}
								<text>[</text>
								<box width={1}>
									<Checkbox.Indicator id="indicator" {...indicator}>
										{#snippet children({ state })}
											<text>{{ mixed: "-", on: "x", off: " " }[markOf(state)]}</text>
										{/snippet}
									</Checkbox.Indicator>
								</box>
								<text>]</text>
								<text id="checkbox says">{words(state)}</text>
							{/snippet}
						</Checkbox.Root>
					{/if}
					<text>Terms</text>
				</Field.Label>
			</Field.Item>
			<Field.Error id="missing" match="valueMissing">Accept them</Field.Error>
			<Field.Error id="error" match="customError" />
			<text id="field says">{stateWords(state)}</text>
		{/snippet}
	</Field.Root>
	<Button id="submit" type="submit"><text>Send</text></Button>
</Form>
<input id="elsewhere" width={10} />
