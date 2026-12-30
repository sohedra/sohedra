<!-- A form with a switch in the app's own look: a track, a thumb that moves and its label. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		Switch,
		type FieldRootProps,
		type FormActions,
		type FormProps,
		type SwitchRootChangeEventDetails,
		type SwitchRootProps,
		type SwitchRootState,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		form = {},
		field = { name: "wifi" },
		root = {},
		checked = $bindable(),
		accepts = () => true,
		mounted = true,
	}: {
		log?: string[];
		form?: Partial<FormProps>;
		field?: Partial<FieldRootProps>;
		root?: Partial<SwitchRootProps>;
		checked?: boolean;
		/** Whether the app takes a new state. */
		accepts?: (next: boolean | undefined) => boolean;
		mounted?: boolean;
	} = $props();

	let actions: FormActions | undefined = $state();
	export const submit = () => actions?.submit();
	export const reset = () => actions?.reset();
	/** The state the app holds now. */
	export const heldChecked = () => checked;

	/** The key or what the mouse did. */
	const cause = (event: SwitchRootChangeEventDetails["event"]) =>
		event && ("sequence" in event ? event.name : event.type);
	const words = (state: SwitchRootState) =>
		[
			state.checked ? "on" : "off",
			state.readOnly && "read-only",
			state.required && "required",
			stateWords(state),
		]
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
			<Field.Label id="label" flexDirection="row" gap={1}>
				<text>Wi-Fi</text>
				{#if mounted}
					<Switch.Root
						id="switch"
						width={5}
						bind:checked={
							() => checked,
							(next) => {
								if (accepts(next)) checked = next;
							}
						}
						{...root}
						onCheckedChange={(next, details) => {
							log.push(`${next}:${details.reason}:${cause(details.event)}`);
							root.onCheckedChange?.(next, details);
						}}
					>
						{#snippet render({ props, state, children })}
							<box
								{...props}
								flexDirection="row"
								paddingLeft={state.checked ? 4 : 0}
								backgroundColor={state.checked ? "green" : "gray"}
							>
								{@render children?.()}
							</box>
							<text id="switch says">{words(state)}</text>
						{/snippet}
						<Switch.Thumb id="thumb">
							{#snippet children({ state })}<text>{state.checked ? "●" : "○"}</text>{/snippet}
						</Switch.Thumb>
					</Switch.Root>
				{/if}
			</Field.Label>
			<Field.Error id="missing" match="valueMissing">Turn it on</Field.Error>
			<Field.Error id="error" match="customError" />
			<text id="field says">{stateWords(state)}</text>
		{/snippet}
	</Field.Root>
	<Button id="submit" type="submit"><text>Save</text></Button>
</Form>
<input id="elsewhere" width={10} />
