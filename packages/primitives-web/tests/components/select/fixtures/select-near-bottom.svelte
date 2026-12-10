<!--
  A select padded until its trigger sits 100px above the viewport's bottom, so it opens upward,
  with a long list and an "Outside" button above: the demo has no layout that measures the page.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Select } from "#lib/components/select/index.js";

	let { onOpenChangeComplete }: { onOpenChangeComplete?: (open: boolean) => void } = $props();

	const items = Array.from({ length: 80 }, (_, index) => `Item ${index + 1}`);

	// Pads the block until its trigger's bottom is 100px above the viewport's bottom.
	const padNearBottom: Attachment<HTMLElement> = (block) => {
		const trigger = block.querySelector('[role="combobox"]') as HTMLElement;
		let padding = 0;
		for (let round = 0; round < 5; round += 1) {
			const gap = document.documentElement.clientHeight - trigger.getBoundingClientRect().bottom;
			if (Math.abs(gap - 100) <= 1) {
				return;
			}
			padding += gap - 100;
			block.style.paddingTop = `${padding}px`;
		}
	};
</script>

<div {@attach padNearBottom}>
	<button type="button">Outside</button>
	<Select.Root {onOpenChangeComplete}>
		<Select.Trigger>Open</Select.Trigger>
		<Select.Portal>
			<Select.Positioner data-testid="positioner" sideOffset={8}>
				<Select.Popup class="reopen-test-popup">
					<Select.ScrollUpArrow />
					<Select.Arrow />
					<Select.List class="reopen-test-list">
						<div aria-hidden="true" style="height: 75px">Start</div>
						{#each items as item (item)}
							<Select.Item value={item}>{item}</Select.Item>
						{/each}
						<div aria-hidden="true" style="height: 75px">End</div>
					</Select.List>
					<Select.ScrollDownArrow />
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</div>
