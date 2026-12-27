<script lang="ts" module>
	export interface Country {
		readonly value: string;
		readonly label: string;
		readonly disabled?: boolean;
		/** The item's `label` prop, where its name isn't what it shows. */
		readonly name?: string;
	}
	export const COUNTRIES: readonly Country[] = [
		{ value: "au", label: "Australia" },
		{ value: "fr", label: "France" },
		{ value: "de", label: "Germany" },
		{ value: "jp", label: "Japan" },
	];
</script>

<script lang="ts">
	import {
		Button,
		Field,
		Form,
		keepPage,
		Select,
		type SelectClearProps,
		type SelectFilterProviderProps,
		type SelectInputProps,
		type SelectListProps,
		type SelectPopupProps,
		type SelectRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		countries = COUNTRIES,
		find,
		isKeyedByPlace = false,
		provider = {},
		input = {},
		clear = {},
		popup = {},
		list = {},
		hasInnerSelect = false,
		onOpenChange,
		onValueChange,
		...root
	}: {
		log?: string[];
		countries?: readonly Country[];
		/** The app's own search, which the select's filter leaves alone then. */
		find?: (query: string) => readonly Country[];
		isKeyedByPlace?: boolean;
		provider?: SelectFilterProviderProps;
		input?: SelectInputProps;
		clear?: SelectClearProps;
		popup?: SelectPopupProps;
		list?: SelectListProps;
		/** Whether the popup has a plain select of its own, for a continent. */
		hasInnerSelect?: boolean;
	} & SelectRootProps<unknown, boolean> = $props();

	let query = $state("");
	const shown = $derived(find ? find(query) : countries);
	const { onValueChange: onQuery, ...filtering } = $derived(provider);
</script>

{#snippet row(country: Country)}
	<Select.Item
		class="item"
		value={country.value}
		label={country.name}
		disabled={country.disabled}
		data-testid={country.label}
	>
		<Select.ItemText>{country.label}</Select.ItemText>
	</Select.Item>
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}>
		<Field.Root>
			<Select.FilterProvider
				filter={find ? null : undefined}
				onValueChange={(next, details) => {
					const isItemPress = details.isItemPress ? " by an item" : "";
					log.push(`query "${next}" ${details.reason}${isItemPress}`);
					onQuery?.(next, details);
					if (!details.isCanceled) {
						query = next;
					}
				}}
				{...filtering}
			>
				<Select.Root
					name="country"
					items={countries}
					onOpenChange={(open, details) => {
						log.push(`${open ? "open" : "close"} ${details.reason}`);
						onOpenChange?.(open, details);
					}}
					onValueChange={(value, details) => {
						log.push(`${JSON.stringify(value)} ${details.reason}`);
						onValueChange?.(value, details);
					}}
					{...root}
				>
					<Select.Trigger class="trigger" data-testid="trigger" accessibility-label="Country">
						<Select.Value data-testid="value" placeholder="Country" />
					</Select.Trigger>
					<Select.Portal data-testid="portal">
						<Select.Positioner data-testid="positioner">
							<Select.Popup class="popup" data-testid="popup" {...popup}>
								<view class="search">
									<Select.Input
										class="input"
										data-testid="input"
										placeholder="Search"
										accessibility-label="Search countries"
										{...input}
									/>
									<Select.Clear class="clear" data-testid="clear" {...clear}
										><text>×</text></Select.Clear
									>
								</view>
								<Select.Empty class="empty" data-testid="empty">
									<text>No country is called “{query}”</text>
								</Select.Empty>
								{#if hasInnerSelect}
									<Select.Root>
										<Select.Trigger data-testid="inner-trigger"
											><Select.Value placeholder="Continent" /></Select.Trigger
										>
										<Select.Portal>
											<Select.Positioner>
												<Select.Popup>
													<Select.Item value="asia" data-testid="Asia"
														><text>Asia</text></Select.Item
													>
													<Select.Item value="europe" data-testid="Europe"
														><text>Europe</text></Select.Item
													>
												</Select.Popup>
											</Select.Positioner>
										</Select.Portal>
									</Select.Root>
								{/if}
								<Select.List data-testid="list" class="list" {...list}>
									{#if isKeyedByPlace}
										{#each shown as country, index (index)}{@render row(country)}{/each}
									{:else}
										{#each shown as country (country.value)}{@render row(country)}{/each}
									{/if}
								</Select.List>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
			</Select.FilterProvider>
		</Field.Root>
		<Button class="send" data-testid="send" type="submit"><text>Send</text></Button>
	</Form>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.trigger,
		.send {
			height: 48px;
			padding: 0 16px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.popup {
			width: 320px;
			border-radius: 16px;
			background-color: white;
		}
		.search {
			display: flex;
			flex-direction: row;
			border-bottom: 1px solid #e4e7eb;
		}
		.input {
			flex: 1;
			height: 44px;
		}
		.clear {
			width: 44px;
			height: 44px;
		}
		.empty {
			padding: 16px;
		}
		.item {
			height: 44px;
			padding: 0 16px;
		}
		.item.ui-highlighted {
			background-color: #e6f0ff;
		}
	}
</style>
