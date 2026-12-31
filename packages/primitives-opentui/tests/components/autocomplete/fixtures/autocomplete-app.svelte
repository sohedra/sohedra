<script lang="ts">
	import {
		Autocomplete,
		Button,
		Field,
		Form,
		type AutocompleteRootActions,
		type AutocompleteRootProps,
		type FieldRootState,
		type FormActions,
	} from "../../../../src/index.js";

	type RootProps = Omit<
		AutocompleteRootProps<unknown>,
		"itemToStringValue" | "onItemHighlighted" | "filter"
	> & {
		itemToStringValue?: (item: never) => string;
		filter?: ((item: never, query: string) => boolean) | null;
		onItemHighlighted?: (value: unknown, details: { reason: string }) => void;
	};

	let {
		log = [],
		items = ["feature", "fix", "docs"],
		label = (item) =>
			typeof item === "object" && item !== null && "label" in item ? `${item.label}` : `${item}`,
		value: givenValue,
		keepsValue = false,
		bound = true,
		root = {},
		inside = false,
		maxHeight,
		field = { name: "tag" },
		quoted = false,
	}: {
		log?: string[];
		items?: unknown[];
		label?: (item: unknown) => string;
		/** The text the app holds. */
		value?: string | null;
		/** The app drops what the autocomplete writes to `value`. */
		keepsValue?: boolean;
		/** Whether the app binds `value`. */
		bound?: boolean;
		root?: RootProps;
		/** Whether the input is in the popup, which the trigger opens. */
		inside?: boolean;
		/** The most rows of the list. */
		maxHeight?: number;
		/** Whether the app draws the value itself, in quotes. */
		quoted?: boolean;
		field?: { name?: string; validationMode?: "onChange" | "onBlur" };
	} = $props();

	const given = $derived(givenValue);
	let value = $derived(given);
	let actions: AutocompleteRootActions | undefined = $state();
	let form: FormActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const submit = () => form?.submit();
	/** The text the app holds now. */
	export const held = () => value;

	const own = $derived({
		items,
		...root,
		onValueChange: (next, details) => {
			log.push(`"${next}":${details.reason}`);
			root.onValueChange?.(next, details);
		},
		onOpenChange: (open, details) => {
			log.push(`${open}:${details.reason}`);
			root.onOpenChange?.(open, details);
		},
	} as AutocompleteRootProps<unknown>);
	const words = (state: FieldRootState) =>
		(["focused", "touched", "dirty", "filled"] as const).filter((word) => state[word]).join(" ");
</script>

{#snippet input()}<Autocomplete.Input id="input" width={14} />{/snippet}

{#snippet parts()}
	<Autocomplete.InputGroup id="group" flexDirection="row" gap={1}>
		{#if !inside}{@render input()}{/if}
		<Autocomplete.Trigger id="trigger" flexDirection="row">
			{#snippet children({ state })}
				{#if quoted}
					<Autocomplete.Value>
						{#snippet children(text)}<text id="value">{`“${text}”`}</text>{/snippet}
					</Autocomplete.Value>
				{:else}
					<Autocomplete.Value id="value" />
				{/if}
				<text id="says">{"placeholder" in state && state.placeholder ? "?" : "-"}</text>
			{/snippet}
		</Autocomplete.Trigger>
		<Autocomplete.Clear id="clear" />
	</Autocomplete.InputGroup>
	<Autocomplete.Portal>
		<Autocomplete.Positioner align="start">
			<Autocomplete.Popup id="popup" border>
				{#if inside}{@render input()}{/if}
				<Autocomplete.List id="list" width={14} {maxHeight}>
					<Autocomplete.Collection>
						{#snippet children(item: unknown)}
							<Autocomplete.Item id={`item ${label(item)}`} value={item}>
								{#snippet children({ state })}
									<text>
										{label(item)}{state.highlighted ? " ›" : ""}{"selected" in state &&
										state.selected
											? " ✓"
											: ""}
									</text>
								{/snippet}
							</Autocomplete.Item>
						{/snippet}
					</Autocomplete.Collection>
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
{/snippet}

{#snippet autocomplete()}
	{#if bound}
		<Autocomplete.Root
			bind:this={actions}
			bind:value={() => value, (next) => !keepsValue && (value = next as string)}
			{...own}
		>
			{@render parts()}
		</Autocomplete.Root>
	{:else}
		<Autocomplete.Root bind:this={actions} {...own}>{@render parts()}</Autocomplete.Root>
	{/if}
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Form
		bind:this={form}
		onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}
	>
		<Field.Root {...field}>
			{#snippet children({ state })}
				<Field.Label id="label"><text>Tag</text></Field.Label>
				{@render autocomplete()}
				<box marginTop={7}>
					<Field.Error id="error" />
					<text id="field says">{words(state) || "-"}</text>
				</box>
			{/snippet}
		</Field.Root>
		<Button id="submit" type="submit"><text>Send</text></Button>
		<Button id="reset" type="reset"><text>Clear</text></Button>
	</Form>
</box>
