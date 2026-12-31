<!-- A sheet of an app's own controls, outside Drawer.Content, and what its render is told. -->
<script lang="ts">
	import {
		Button,
		Checkbox,
		Drawer,
		Input,
		ScrollArea,
		Select,
		Slider,
	} from "../../../../src/index.js";

	let {
		log = [],
		defaultOpen = false,
		modal = true,
	}: { log?: string[]; defaultOpen?: boolean; modal?: boolean } = $props();
</script>

<Drawer.Root
	{defaultOpen}
	{modal}
	onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
>
	<Drawer.Trigger id="trigger"><text>Open</text></Drawer.Trigger>
	<Drawer.Portal>
		<Drawer.Viewport justifyContent="flex-end">
			<Drawer.Popup id="popup" height={18} border>
				{#snippet render({ props, state, children })}
					<box {...props} borderColor={state.swiping ? "green" : "gray"}>
						<text id="state">{state.swiping ? "dragged" : "at rest"}</text>
						{@render children?.()}
					</box>
				{/snippet}
				<text id="grip">====</text>
				{#each { length: 3 }, row (row)}
					<Button id={`row ${row}`} width="100%" onPress={() => void log.push(`row ${row}`)}>
						<text>Row {row}</text>
					</Button>
				{/each}
				<Checkbox.Root id="wrap">
					{#snippet children({ state })}<text>{state.checked ? "[x]" : "[ ]"} wrap</text>{/snippet}
				</Checkbox.Root>
				<Input id="name" width={12} />
				<Slider.Root max={10} width={12} onValueChange={(value) => void log.push(`size ${value}`)}>
					<Slider.Control height={1}>
						<Slider.Track id="track" height={1} width="100%">
							<Slider.Thumb id="thumb"><text>o</text></Slider.Thumb>
						</Slider.Track>
					</Slider.Control>
				</Slider.Root>
				<scrollbox id="scroller" height={2} flexShrink={0}>
					{#each { length: 9 }, line (line)}<text>line {line}</text>{/each}
				</scrollbox>
				<ScrollArea.Root height={2} flexShrink={0}>
					<ScrollArea.Viewport id="area">
						<ScrollArea.Content>
							{#each { length: 9 }, line (line)}<text>part {line}</text>{/each}
						</ScrollArea.Content>
					</ScrollArea.Viewport>
				</ScrollArea.Root>
				<Select.Root>
					<Select.Trigger id="unit" alignSelf="flex-start">
						<Select.Value placeholder="Any" />
					</Select.Trigger>
					<Select.Portal>
						<Select.Positioner side="right">
							<Select.Popup id="units">
								<Select.Item id="nano" value="nano"><text>nano</text></Select.Item>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
				<Button id="off" disabled><text>Off</text></Button>
				<Drawer.Close id="close"><text>Done</text></Drawer.Close>
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
