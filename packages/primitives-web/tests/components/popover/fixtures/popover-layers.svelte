<!--
  Popovers that stack without one tree, which the demo can't: First, Second and Third on their own
  handles, Nested in First's popup, and First's popup remounted by `firstPopupKey`. No popup takes
  focus as it opens, so focus stays where a test puts it.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";
	import type { PopoverRootChangeEventDetails } from "#lib/components/popover/popover-types.js";

	type Name = "first" | "second" | "third" | "nested";

	let {
		firstOpen = $bindable(),
		secondOpen = $bindable(),
		thirdOpen = $bindable(),
		nestedOpen = $bindable(),
		third = false,
		nested = false,
		firstPopupKey = 0,
		onOpenChange,
	}: {
		firstOpen?: boolean;
		secondOpen?: boolean;
		thirdOpen?: boolean;
		nestedOpen?: boolean;
		third?: boolean;
		nested?: boolean;
		firstPopupKey?: number;
		onOpenChange?: (name: Name, open: boolean, details: PopoverRootChangeEventDetails) => void;
	} = $props();

	const firstHandle = Popover.createHandle();
	const secondHandle = Popover.createHandle();
	const thirdHandle = Popover.createHandle();

	function changeOf(name: Name) {
		return (open: boolean, details: PopoverRootChangeEventDetails) =>
			onOpenChange?.(name, open, details);
	}
</script>

<Popover.Trigger handle={firstHandle}>Open first</Popover.Trigger>
<Popover.Trigger handle={secondHandle}>Open second</Popover.Trigger>
{#if third}<Popover.Trigger handle={thirdHandle}>Open third</Popover.Trigger>{/if}

<Popover.Root handle={firstHandle} bind:open={firstOpen} onOpenChange={changeOf("first")}>
	<Popover.Portal>
		<Popover.Positioner>
			{#key firstPopupKey}
				<Popover.Popup data-testid="first" initialFocus={false} aria-label="First">
					{#if nested}
						<Popover.Root bind:open={nestedOpen} onOpenChange={changeOf("nested")}>
							<Popover.Trigger>Open nested</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner>
									<Popover.Popup data-testid="nested" initialFocus={false} aria-label="Nested"
										>Nested</Popover.Popup
									>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					{/if}
				</Popover.Popup>
			{/key}
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>

<Popover.Root handle={secondHandle} bind:open={secondOpen} onOpenChange={changeOf("second")}>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="second" initialFocus={false} aria-label="Second"
				>Second</Popover.Popup
			>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>

{#if third}
	<Popover.Root handle={thirdHandle} bind:open={thirdOpen} onOpenChange={changeOf("third")}>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="third" initialFocus={false} aria-label="Third"
					>Third</Popover.Popup
				>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/if}
