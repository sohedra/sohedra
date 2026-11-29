<!--
  An open select aligned with its trigger, with the geometry of its trigger, value, positioner,
  scroller and selected item's text stubbed: the demo gives Select.ItemText no props to stub.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Select } from "#lib/components/select/index.js";

	let {
		stub,
		scroll,
		triggerTop,
		positionerHeight,
		listScrollHeight,
		listClientHeight,
		selectedTextTop,
		popupMaxHeight = "none",
		uncontrolledOpen = false,
		popupScroller = false,
	}: {
		/** Gives `target` an own `property` of `value` until the test ends. */
		stub: (target: object, property: string, value: unknown) => void;
		scroll: { get(): number; set(value: number): void };
		/** The top of the trigger and its value, in pixels. */
		triggerTop: number;
		positionerHeight: number;
		listScrollHeight: number;
		listClientHeight: number;
		/** The top of the selected item's text; its real box when not given. */
		selectedTextTop?: number;
		popupMaxHeight?: string;
		/** Opens with `defaultOpen`; otherwise `open` stays true whatever the select writes. */
		uncontrolledOpen?: boolean;
		/** Puts the items right in the Popup, which then scrolls, instead of in a List. */
		popupScroller?: boolean;
	} = $props();

	function stubRect(node: HTMLElement, left: number, top: number, width: number, height: number) {
		stub(node, "getBoundingClientRect", () => ({
			x: left,
			y: top,
			left,
			top,
			width,
			height,
			right: left + width,
			bottom: top + height,
			toJSON: () => ({}),
		}));
		// Floating UI derives the scale from the rect against the offset box: both must agree.
		stub(node, "offsetWidth", width);
		stub(node, "offsetHeight", height);
	}

	const rect =
		(left: number, top: number, width: number, height: number): Attachment<HTMLElement> =>
		(node) =>
			stubRect(node, left, top, width, height);

	const scroller: Attachment<HTMLElement> = (node) => {
		Object.defineProperty(node, "scrollTop", {
			configurable: true,
			get: () => scroll.get(),
			set: (value: number) => {
				scroll.set(value);
			},
		});
		stub(node, "scrollHeight", listScrollHeight);
		stub(node, "clientHeight", listClientHeight);
	};
	const selectedText: Attachment<HTMLElement> = (node) => {
		if (selectedTextTop !== undefined) {
			stubRect(node, 10, selectedTextTop, 80, 30);
		}
	};
</script>

{#snippet items()}
	<Select.Item value="selected">
		<Select.ItemText {@attach selectedText}>Selected</Select.ItemText>
	</Select.Item>
	<Select.Item value="other"><Select.ItemText>Other</Select.ItemText></Select.Item>
{/snippet}

{#snippet content()}
	<Select.Trigger {@attach rect(10, triggerTop, 80, 30)}>
		<Select.Value {@attach rect(10, triggerTop, 60, 30)} />
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner data-testid="positioner" {@attach rect(10, 0, 108, positionerHeight)}>
			{#if popupScroller}
				<Select.Popup data-testid="popup" style="max-height: {popupMaxHeight}" {@attach scroller}
					>{@render items()}</Select.Popup
				>
			{:else}
				<Select.Popup data-testid="popup" style="max-height: {popupMaxHeight}">
					<Select.List data-testid="list" {@attach scroller}>{@render items()}</Select.List>
				</Select.Popup>
			{/if}
		</Select.Positioner>
	</Select.Portal>
{/snippet}

{#if uncontrolledOpen}
	<Select.Root defaultOpen defaultValue="selected">{@render content()}</Select.Root>
{:else}
	<Select.Root bind:open={() => true, () => {}} defaultValue="selected"
		>{@render content()}</Select.Root
	>
{/if}
