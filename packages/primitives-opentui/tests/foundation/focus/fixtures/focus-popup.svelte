<!-- Buttons around a popover with two buttons, a list that scrolls below it, and what was pressed. -->
<script lang="ts">
	import { Button, Popover, type PopoverPopupProps } from "../../../../src/index.js";

	let {
		modal = false,
		closable = true,
		empty = false,
		pressed = [],
		...popup
	}: {
		modal?: boolean | "trap-focus";
		closable?: boolean;
		empty?: boolean;
		pressed?: string[];
	} & Pick<PopoverPopupProps, "initialFocus" | "finalFocus"> = $props();

	let hasSecond = $state(true);
	const press = (name: string) => () => void pressed.push(name);
</script>

<Button id="before" onPress={press("before")}><text>Before</text></Button>
<Popover.Root {modal}>
	<Popover.Trigger id="trigger"><text>Open</text></Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner collisionPadding={0} side="right">
			<Popover.Popup id="popup" {...popup}>
				{#if !empty}
					<Button id="first" onPress={press("first")}><text>First</text></Button>
					{#if hasSecond}
						<Button id="second" onPress={() => (hasSecond = false)}><text>Second</text></Button>
					{/if}
				{/if}
				{#if closable}<Popover.Close id="close"><text>Close</text></Popover.Close>{/if}
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<Button id="after" onPress={press("after")}><text>After</text></Button>
<scrollbox id="list" height={3}>
	{#each { length: 9 } as _, row (row)}<text>row {row}</text>{/each}
</scrollbox>
