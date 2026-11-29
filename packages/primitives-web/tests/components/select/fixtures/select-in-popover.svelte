<!--
  A Select inside a Popover's popup, which the demo can't hold; `variant` picks the select. An
  "Outside" button before the popover stands for the page around both.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import type {
		PopoverPopupProps,
		PopoverRootProps,
	} from "#lib/components/popover/popover-types.js";
	import { Select } from "#lib/components/select/index.js";
	import type { SelectRootProps } from "#lib/components/select/select-types.js";

	let {
		variant = "aligned",
		popoverProps = {},
		popoverPopupProps = {},
		selectProps = {},
		items = [
			{ value: "one", label: "One" },
			{ value: "two", label: "Two" },
		],
	}: {
		/**
		 * The select: item-aligned with a placeholder, labelled with a List and scroll arrows, or
		 * opened by a button through its bound `open`.
		 */
		variant?: "aligned" | "listed" | "programmatic";
		popoverProps?: Partial<PopoverRootProps>;
		popoverPopupProps?: Partial<PopoverPopupProps>;
		selectProps?: Partial<SelectRootProps<unknown, boolean>>;
		items?: { value: string; label: string }[];
	} = $props();

	let selectOpen = $state(false);
</script>

{#snippet options()}
	{#each items as item (item.value)}
		<Select.Item value={item.value}>{item.label}</Select.Item>
	{/each}
{/snippet}

<button type="button">Outside</button>
<Popover.Root {...popoverProps}>
	<Popover.Trigger>Open popover</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover-popup" {...popoverPopupProps}>
				{#if variant === "listed"}
					<Select.Root {...selectProps}>
						<Select.Label>Apple</Select.Label>
						<Select.Trigger data-testid="select-trigger">
							<Select.Value placeholder="Select apple" />
						</Select.Trigger>
						<Select.Portal>
							<Select.Positioner sideOffset={8}>
								<Select.Popup>
									<Select.ScrollUpArrow />
									<Select.List>{@render options()}</Select.List>
									<Select.ScrollDownArrow />
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				{:else if variant === "programmatic"}
					<button type="button" onclick={() => (selectOpen = true)}>
						Open select programmatically
					</button>
					<Select.Root bind:open={selectOpen} {...selectProps}>
						<Select.Trigger data-testid="select-trigger">
							<Select.Value placeholder="Pick one" />
						</Select.Trigger>
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup>{@render options()}</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				{:else}
					<Select.Root {...selectProps}>
						<Select.Trigger data-testid="select-trigger">
							<Select.Value placeholder="Pick one" />
						</Select.Trigger>
						<Select.Portal>
							<Select.Positioner alignItemWithTrigger>
								<Select.Popup>{@render options()}</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
				{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
