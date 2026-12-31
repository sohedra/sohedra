<script lang="ts" module>
	export const TAGS = ["feature", "fix", "docs", "test"];

	export interface AppAutocompleteApi {
		root?: AutocompleteRootActions;
		/** The app writes `value` itself. */
		write?: (value: string | null) => void;
	}
	export type AppAutocompleteProps = {
		log?: string[];
		api?: AppAutocompleteApi;
		items?: AutocompleteRootProps<unknown>["items"];
		/** What an item is called. */
		toName?: (item: never) => string;
		/** Whether the input is in the popup, which the trigger opens. */
		isInside?: boolean;
		/** Whether the app holds the value: it writes what it is told. */
		isOwned?: boolean;
		direction?: "ltr" | "rtl";
		field?: FieldRootProps;
		item?: AutocompleteItemProps;
	} & Omit<AutocompleteRootProps<unknown>, "items">;
</script>

<script lang="ts">
	import {
		Autocomplete,
		type AutocompleteItemProps,
		type AutocompleteRootActions,
		type AutocompleteRootProps,
		Button,
		DirectionProvider,
		Field,
		type FieldRootProps,
		Form,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		items = TAGS,
		toName = String,
		isInside = false,
		isOwned = false,
		direction = "ltr",
		field = {},
		item = {},
		onValueChange,
		onOpenChange,
		...root
	}: AppAutocompleteProps = $props();

	let actions: AutocompleteRootActions | undefined = $state();
	let owned: string | null | undefined = $state("");
	$effect(() => {
		api.root = actions;
		api.write = (value) => (owned = value);
	});
	const value = $derived(isOwned ? { value: owned } : {});
	// Boundary: the app names its own items, whose type a test gives.
	const name = $derived(toName as (item: unknown) => string);
</script>

{#snippet input()}
	<Autocomplete.Input class="input" placeholder="Tag" data-testid="input" />
{/snippet}

<DirectionProvider {direction}>
	<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
		<Form onFormSubmit={(values: object) => void log.push(`submit ${JSON.stringify(values)}`)}>
			<Field.Root name="tag" {...field}>
				{#snippet children({ state })}
					<Autocomplete.Root
						bind:this={actions}
						{items}
						onValueChange={(next, details) => {
							log.push(`"${next}" ${details.reason}`);
							onValueChange?.(next, details);
							if (isOwned && !details.isCanceled) {
								owned = next;
							}
						}}
						onOpenChange={(open, details) => {
							log.push(`${open ? "open" : "close"} ${details.reason}`);
							onOpenChange?.(open, details);
						}}
						{...value}
						{...root}
					>
						<Autocomplete.InputGroup class="group" data-testid="group">
							{#if !isInside}{@render input()}{/if}
							<Autocomplete.Trigger data-testid="trigger">
								<Autocomplete.Value data-testid="value" />
								<Autocomplete.Icon />
							</Autocomplete.Trigger>
							<Autocomplete.Clear data-testid="clear" />
						</Autocomplete.InputGroup>
						<Autocomplete.Portal data-testid="portal">
							<Autocomplete.Positioner data-testid="positioner" align="start">
								<Autocomplete.Popup class="popup" data-testid="popup">
									{#if isInside}{@render input()}{/if}
									<Autocomplete.Empty data-testid="empty"><text>No tag</text></Autocomplete.Empty>
									<Autocomplete.List data-testid="list">
										<Autocomplete.Collection>
											{#snippet children(tag: unknown)}
												<Autocomplete.Item
													class="item"
													value={tag}
													data-testid={name(tag)}
													{...item}
												>
													<text>{name(tag)}</text>
												</Autocomplete.Item>
											{/snippet}
										</Autocomplete.Collection>
									</Autocomplete.List>
								</Autocomplete.Popup>
							</Autocomplete.Positioner>
						</Autocomplete.Portal>
					</Autocomplete.Root>
					<text data-testid="state">
						{["touched", "dirty", "filled", "focused"]
							.filter((each) => state[each as keyof typeof state])
							.concat(state.valid === false ? "invalid" : state.valid ? "valid" : [])
							.join(" ")}
					</text>
					<Field.Error data-testid="error" />
				{/snippet}
			</Field.Root>
			<Button data-testid="submit" type="submit"><text>Send</text></Button>
			<Button data-testid="reset" type="reset"><text>Clear</text></Button>
		</Form>
	</scroll-view>
</DirectionProvider>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.input {
			height: 48px;
		}
		.item {
			height: 44px;
		}
		.item.ui-highlighted {
			background-color: #e6f0ff;
		}
	}
</style>
