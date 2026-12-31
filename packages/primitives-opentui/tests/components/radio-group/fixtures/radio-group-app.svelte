<!-- Sizes to choose one of, in a form, each radio in the app's own look beside its label. -->
<script lang="ts" module>
	import type { RadioRootProps } from "../../../../src/index.js";

	export interface Size extends Partial<Omit<RadioRootProps, "children">> {
		/** What it is called, its id, and its value unless it has one. */
		label: string;
		/** Whether its Field.Item is disabled. */
		itemDisabled?: boolean;
	}
</script>

<script lang="ts">
	import {
		DirectionProvider,
		Field,
		Form,
		Radio,
		RadioGroup,
		type FieldRootProps,
		type FieldRootState,
		type FormActions,
		type FormProps,
		type RadioGroupProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		form = {},
		field = { name: "size" },
		group = {},
		sizes = [{ label: "small" }, { label: "medium" }, { label: "large" }],
		value = $bindable(),
		accepts = () => true,
		direction = "ltr",
		keepMounted = false,
		inside = false,
		labelled = true,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		field?: Partial<FieldRootProps>;
		group?: Partial<RadioGroupProps>;
		sizes?: Size[];
		value?: unknown;
		/** Whether the app takes a new value. */
		accepts?: (next: unknown) => boolean;
		direction?: "ltr" | "rtl";
		/** Whether an indicator stays while its radio isn't chosen. */
		keepMounted?: boolean;
		/** Whether something in the group that isn't a radio takes focus too. */
		inside?: boolean;
		/** Whether each radio has a label of its own. */
		labelled?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	export const reset = () => actions?.reset();
	/** The value the app holds now. */
	export const heldValue = () => value;
</script>

{#snippet radio({ label, itemDisabled: _, ...own }: Size)}
	<Radio.Root id={label} value={label} minWidth={3} {...own}>
		{#snippet children({ state })}
			<Radio.Indicator id={`${label} mark`} {keepMounted}>
				{#snippet children({ state })}
					<text>{state.checked ? "●" : "○"}</text>
				{/snippet}
			</Radio.Indicator>
			<text id={`${label} says`}>
				{[
					state.checked && "on",
					state.readOnly && "read-only",
					state.required && "required",
					state.disabled && "disabled",
				]
					.filter(Boolean)
					.join(" ") || "-"}
			</text>
		{/snippet}
	</Radio.Root>
{/snippet}

<input id="before" width={10} />
<DirectionProvider {direction}>
	<Form
		bind:this={actions}
		{...form}
		onFormSubmit={(values) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Field.Root {...field}>
			{#snippet children({ state }: { state: FieldRootState })}
				<Field.Label id="label"><text>Size</text></Field.Label>
				<RadioGroup
					bind:value={
						() => value,
						(next) => {
							if (accepts(next)) value = next;
						}
					}
					{...group}
					onValueChange={(next, details) => {
						log.push(`${JSON.stringify(next)}:${details.reason}`);
						group.onValueChange?.(next, details);
					}}
				>
					{#each sizes as size (size.label)}
						{#if labelled}
							<Field.Item disabled={size.itemDisabled}>
								<Field.Label id={`${size.label} label`} flexDirection="row" gap={1}>
									{@render radio(size)}
									<text>{size.label}</text>
								</Field.Label>
							</Field.Item>
						{:else}
							{@render radio(size)}
						{/if}
					{/each}
					{#if inside}<box id="inside" focusable width={4} height={1}></box>{/if}
				</RadioGroup>
				<Field.Error id="missing" match="valueMissing">Choose one</Field.Error>
				<Field.Error id="error" match="customError" />
				<text id="field says">{stateWords(state)}</text>
			{/snippet}
		</Field.Root>
	</Form>
</DirectionProvider>
<input id="after" width={10} />
