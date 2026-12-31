<!--
	A non-modal Popover that Tab leaves: `final-focus` animates out between `before` and `after`
	(`exit` too, returning focus to its trigger; `after` has `tabindex="0"`, which WebKit's Tab needs);
	`adjacent` changes a "Candidate" button beside a `target` (by `change`) while the popup closes.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	type Change = "disabled" | "tabIndex" | "hidden" | "removed" | "inserted" | "reordered";

	let {
		scenario,
		direction = "forward",
		tabindex = -1,
		finalFocusType = "ref",
		change = "disabled",
	}: {
		scenario: "final-focus" | "exit" | "adjacent";
		direction?: "forward" | "backward";
		tabindex?: number;
		finalFocusType?: "ref" | "function";
		change?: Change;
	} = $props();

	let finalFocusElement: HTMLButtonElement | undefined = $state();
	let open = $state(false);

	function attachFinalFocus(node: HTMLButtonElement) {
		finalFocusElement = node;
		return () => {
			finalFocusElement = undefined;
		};
	}

	const controls = $derived.by(() => {
		let list: ("target" | "candidate")[];
		if (change === "inserted") {
			list = open ? ["candidate"] : ["target", "candidate"];
		} else if (change === "reordered") {
			list = open ? ["candidate", "target"] : ["target", "candidate"];
		} else {
			list = change === "removed" && !open ? ["target"] : ["candidate", "target"];
		}
		return direction === "backward" ? list.reverse() : list;
	});
</script>

{#snippet popover(className?: string)}
	<Popover.Root modal={false} bind:open>
		<Popover.Trigger {tabindex}>Toggle</Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup
					class={className}
					data-testid="popup"
					finalFocus={
						scenario !== "final-focus"
							? undefined
							: finalFocusType === "ref"
								? finalFocusElement
								: () => true
					}
				>
					<button data-testid="inside">Inside</button>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/snippet}

{#snippet adjacentControls()}
	{#each controls as key (key)}
		{#if key === "target"}
			<button data-testid="target">Target</button>
		{:else}
			<button
				disabled={change === "disabled" && !open}
				tabindex={change === "tabIndex" && !open ? -1 : 0}
				hidden={change === "hidden" && !open}
			>
				Candidate
			</button>
		{/if}
	{/each}
{/snippet}

{#if scenario !== "adjacent"}
	<style>
		.popup {
			transition: opacity 200ms;
		}
		.popup[data-ending-style] {
			opacity: 0;
		}
	</style>
	<button data-testid="before">Before</button>
	{@render popover("popup")}
	<button tabindex="0" data-testid="after">After</button>
	<button {@attach attachFinalFocus}>Final focus</button>
{:else}
	{#if direction === "backward"}{@render adjacentControls()}{/if}
	{@render popover()}
	{#if direction === "forward"}{@render adjacentControls()}{/if}
{/if}
