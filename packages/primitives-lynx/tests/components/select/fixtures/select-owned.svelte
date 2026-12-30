<script lang="ts" module>
	export interface OwnedSelectApi {
		root?: SelectRootActions;
		setOpen?: (open: boolean) => void;
		setValue?: (value: unknown) => void;
	}
</script>

<script lang="ts">
	import {
		keepPage,
		Select,
		type SelectRootActions,
		type SelectRootOpenChangeEventDetails,
	} from "../../../../src/index.js";

	let {
		api = {},
		log = [],
		startsOpen = false,
		applies = "now",
		opensAsItAttaches = false,
		closesAsItOpens = false,
		setsOnOpen,
		values = ["Small", "Medium", "Large"],
		value: first = null,
		textOf = String,
		onOpenChange,
		onOpenChangeComplete,
	}: {
		api?: OwnedSelectApi;
		log?: string[];
		startsOpen?: boolean;
		/** Whether the app follows a change: in its handler, a microtask later or never. */
		applies?: "now" | "later" | "never";
		/** Whether something in the select opens it as it comes on the page. */
		opensAsItAttaches?: boolean;
		/** Whether an effect of the app closes the select each time it is open. */
		closesAsItOpens?: boolean;
		/** The value the app gives the select as it opens, from the one before. */
		setsOnOpen?: (value: unknown) => unknown;
		values?: readonly unknown[];
		value?: unknown;
		textOf?: (value: unknown) => string;
		onOpenChange?: (open: boolean, details: SelectRootOpenChangeEventDetails) => void;
		onOpenChangeComplete?: (open: boolean) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let open = $state(startsOpen);
	// svelte-ignore state_referenced_locally
	let value: unknown = $state.raw(first);
	let actions: SelectRootActions | undefined = $state();
	// The app's other code reaches the select through `api`.
	$effect(() => {
		api.root = actions;
		api.setOpen = (next) => (open = next);
		api.setValue = (next) => (value = next);
	});
	// The app closes the select in the update that opened it.
	$effect(() => {
		if (closesAsItOpens && open) {
			open = false;
		}
	});

	function apply(change: () => void) {
		if (applies === "now") {
			change();
		} else if (applies === "later") {
			queueMicrotask(change);
		}
	}
</script>

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<Select.Root
		bind:this={actions}
		bind:open={() => open, () => {}}
		bind:value={() => value, () => {}}
		isItemEqualToValue={(item: unknown, chosen: unknown) => textOf(item) === textOf(chosen)}
		itemToStringLabel={textOf}
		onOpenChange={(next, details) => {
			log.push(`${next ? "open" : "close"} ${details.reason}`);
			onOpenChange?.(next, details);
			if (details.isCanceled) return;
			if (next && setsOnOpen) {
				value = setsOnOpen(value);
			}
			apply(() => (open = next));
		}}
		onOpenChangeComplete={(next) => {
			log.push(next ? "opened" : "closed");
			onOpenChangeComplete?.(next);
		}}
		onValueChange={(next: unknown) => {
			log.push(`value ${next === null ? "none" : textOf(next)}`);
			apply(() => (value = next));
		}}
	>
		{#if opensAsItAttaches}
			<view class="hint" {@attach () => void (open = true)}><text>New: more sizes</text></view>
		{/if}
		<Select.Trigger class="size" data-testid="trigger" accessibility-label="Size">
			<Select.Value data-testid="value" placeholder="Size" />
		</Select.Trigger>
		<Select.Portal data-testid="portal">
			<Select.Positioner data-testid="positioner">
				<Select.Popup class="sizes" data-testid="popup">
					<Select.List>
						{#each values as each (each)}
							<Select.Item class="item" value={each} data-testid={textOf(each)}>
								<Select.ItemText>{textOf(each)}</Select.ItemText>
							</Select.Item>
						{/each}
					</Select.List>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.size {
			height: 40px;
			padding: 0 12px;
			border: 1px solid #cbd2d9;
			border-radius: 8px;
		}
		.sizes {
			padding: 4px;
			border-radius: 12px;
			background-color: white;
		}
		.item {
			height: 44px;
			padding: 0 12px;
		}
		.item.ui-highlighted {
			background-color: #f1f3f5;
		}
		.hint {
			padding: 8px;
		}
	}
</style>
