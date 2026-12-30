<script lang="ts" module>
	import type { SelectItemProps } from "../../../../src/index.js";

	export interface Country {
		value: unknown;
		label: string;
		props?: Partial<SelectItemProps>;
	}

	export const COUNTRIES: Country[] = [
		{ value: "au", label: "Australia" },
		{ value: "fr", label: "France" },
		{ value: "de", label: "Germany" },
		{ value: "jp", label: "Japan" },
	];
</script>

<script lang="ts">
	import {
		Button,
		Dialog,
		Select,
		type SelectClearProps,
		type SelectEmptyProps,
		type SelectFilterProviderProps,
		type SelectInputProps,
		type SelectListProps,
		type SelectPopupProps,
		type SelectRootProps,
		type SelectTriggerProps,
	} from "../../../../src/index.js";

	type RootProps = Omit<
		SelectRootProps<unknown, boolean>,
		"itemToStringLabel" | "itemToStringValue" | "isItemEqualToValue" | "onItemHighlighted"
	> & {
		onItemHighlighted?(value: unknown, details: { reason: string; index: number }): void;
	};

	let {
		log = [],
		provider = {},
		query: givenQuery,
		keepsQuery = false,
		value: givenValue,
		open: givenOpen,
		keepsOpen = false,
		root = {},
		trigger = {},
		input = {},
		clear = {},
		search = {},
		popup = {},
		list = {},
		emptyProps = {},
		items = COUNTRIES,
		groups,
		empty = "No match",
		hasInput = true,
		inDialog = false,
		nested = false,
		mounted = true,
	}: {
		log?: string[];
		provider?: Partial<SelectFilterProviderProps>;
		/** The text of the search field, as the app holds it. */
		query?: string;
		/** The app drops what the select writes to `query`. */
		keepsQuery?: boolean;
		value?: unknown;
		open?: boolean;
		keepsOpen?: boolean;
		root?: RootProps;
		trigger?: Partial<SelectTriggerProps>;
		input?: Partial<SelectInputProps>;
		clear?: Partial<SelectClearProps>;
		/** Options of the row the field and Clear are in. */
		search?: { focusable?: boolean };
		popup?: Partial<SelectPopupProps>;
		list?: Partial<SelectListProps>;
		emptyProps?: Partial<SelectEmptyProps>;
		/** The countries, or a function that finds them for the text. */
		items?: Country[] | ((query: string) => Country[]);
		groups?: { name: string; items: Country[] }[];
		/** What the line for no match says: `{query}` stands for the text. */
		empty?: string;
		hasInput?: boolean;
		inDialog?: boolean;
		/** Puts a plain select of regions below the countries. */
		nested?: boolean;
		mounted?: boolean;
	} = $props();

	const queryGiven = $derived(givenQuery);
	const valueGiven = $derived(givenValue);
	const openGiven = $derived(givenOpen);
	let query = $derived(queryGiven);
	let value = $derived(valueGiven);
	let open = $derived(openGiven);
	const found = $derived(typeof items === "function" ? items(query ?? "") : items);

	export const setOpen = (next: boolean) => void (open = next);
</script>

{#snippet item({ value: itemValue, label, props }: Country)}
	<Select.Item id={`item ${label}`} value={itemValue} flexDirection="row" {...props}>
		{#snippet children({ state })}
			<text>{state.highlighted ? "› " : "  "}</text>
			<Select.ItemText>{label}</Select.ItemText>
			<Select.ItemIndicator marginLeft={1}><text>✓</text></Select.ItemIndicator>
		{/snippet}
	</Select.Item>
{/snippet}

{#snippet select()}
	<Select.FilterProvider
		bind:value={() => query, (next) => !keepsQuery && (query = next)}
		{...provider}
		onValueChange={(next, details) => {
			log.push(`"${next}":${details.reason}${details.isItemPress ? ":item" : ""}`);
			provider.onValueChange?.(next, details);
		}}
	>
		<Select.Root
			bind:value={() => value, (next) => (value = next)}
			bind:open={() => open, (next) => !keepsOpen && (open = next)}
			items={COUNTRIES}
			{...root}
			onValueChange={(next, details) => {
				log.push(`${JSON.stringify(next)}:${details.reason}`);
				root.onValueChange?.(next, details);
			}}
			onOpenChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				root.onOpenChange?.(next, details);
			}}
		>
			<Select.Trigger id="trigger" {...trigger}>
				<Select.Value id="value" placeholder="Country" />
			</Select.Trigger>
			<Select.Portal>
				<Select.Positioner id="positioner" align="start">
					<Select.Popup id="popup" border borderStyle="rounded" padding={0} {...popup}>
						<box id="search" flexDirection="row" flexShrink={0} {...search}>
							{#if hasInput}
								<Select.Input id="input" width={14} {...input}>
									{#snippet render({ props, state })}
										<text id="ring" flexShrink={0}>{state.highlighted ? "?" : ":"}</text>
										<input {...props} />
									{/snippet}
								</Select.Input>
							{/if}
							<Select.Clear id="clear" {...clear}>
								{#snippet children({ state })}<text>{state.disabled ? "-" : "x"}</text>{/snippet}
							</Select.Clear>
						</box>
						<Select.Empty id="empty" {...emptyProps}>
							<text>{empty.replace("{query}", query ?? "")}</text>
						</Select.Empty>
						<Select.List id="list" minWidth={16} {...list}>
							{#if groups}
								{#each groups as group (group.name)}
									<Select.Group id={`group ${group.name}`}>
										<Select.GroupLabel><text>{group.name}</text></Select.GroupLabel>
										{#each group.items as entry (entry.value)}{@render item(entry)}{/each}
									</Select.Group>
								{/each}
							{:else}
								{#each found as entry (entry.value)}{@render item(entry)}{/each}
							{/if}
						</Select.List>
						{#if nested}
							<Select.Root modal={false}>
								<Select.Trigger id="region"><Select.Value placeholder="Region" /></Select.Trigger>
								<Select.Portal>
									<Select.Positioner side="right">
										<Select.Popup id="regions">
											{#each ["North", "South"] as region (region)}
												<Select.Item value={region}>
													<Select.ItemText>{region}</Select.ItemText>
												</Select.Item>
											{/each}
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						{/if}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</Select.FilterProvider>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start">
	{#if inDialog}
		<Dialog.Root defaultOpen>
			<Dialog.Portal>
				<Dialog.Popup id="dialog" position="absolute" border>{@render select()}</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{:else}
		{#if mounted}{@render select()}{/if}
		<Button id="after" onPress={() => void log.push("pressed:after")}><text>After</text></Button>
	{/if}
</box>
