<!--
  Popovers that stack without one tree, which the demo can't: First, Second and Third on their own
  handles, a trigger on the page or in another's popup (`…TriggerIn`), Nested in First's popup, a
  modal Second, and First's popup remounted by a key. No popup takes focus as it opens.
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
		secondModal = false,
		firstTriggerIn = "page",
		secondTriggerIn = "page",
		firstPopupKey = 0,
		onOpenChange,
		onSubmit,
	}: {
		firstOpen?: boolean;
		secondOpen?: boolean;
		thirdOpen?: boolean;
		nestedOpen?: boolean;
		third?: boolean;
		nested?: boolean;
		secondModal?: boolean;
		firstTriggerIn?: "page" | "second";
		secondTriggerIn?: "page" | "first";
		firstPopupKey?: number;
		onOpenChange?: (name: Name, open: boolean, details: PopoverRootChangeEventDetails) => void;
		onSubmit?: () => void;
	} = $props();

	const firstHandle = Popover.createHandle();
	const secondHandle = Popover.createHandle();
	const thirdHandle = Popover.createHandle();

	function changeOf(name: Name) {
		return (open: boolean, details: PopoverRootChangeEventDetails) =>
			onOpenChange?.(name, open, details);
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		onSubmit?.();
	}
</script>

{#snippet firstTrigger()}
	<Popover.Trigger handle={firstHandle}>Open first</Popover.Trigger>
{/snippet}

{#snippet secondTrigger()}
	<Popover.Trigger handle={secondHandle}>Open second</Popover.Trigger>
{/snippet}

{#if firstTriggerIn === "page"}{@render firstTrigger()}{/if}
{#if secondTriggerIn === "page"}{@render secondTrigger()}{/if}
{#if third}<Popover.Trigger handle={thirdHandle}>Open third</Popover.Trigger>{/if}

<Popover.Root handle={firstHandle} bind:open={firstOpen} onOpenChange={changeOf("first")}>
	<Popover.Portal>
		<Popover.Positioner>
			{#key firstPopupKey}
				<Popover.Popup data-testid="first" initialFocus={false} aria-label="First">
					{#if secondTriggerIn === "first"}{@render secondTrigger()}{/if}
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

<Popover.Root
	handle={secondHandle}
	bind:open={secondOpen}
	modal={secondModal}
	onOpenChange={changeOf("second")}
>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="second" initialFocus={false} aria-label="Second">
				{#if firstTriggerIn === "second"}{@render firstTrigger()}{/if}
				<form onsubmit={submit}>
					<input aria-label="Second input" />
					<button type="submit">Submit</button>
				</form>
				<!-- Keeps focus where it is, so only the press can close a popover. -->
				<button type="button" onmousedown={(event) => event.preventDefault()}>
					Inside second
				</button>
			</Popover.Popup>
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
