<script lang="ts">
	import {
		Button,
		Combobox,
		Menu,
		Popover,
		Select,
		Slider,
		Tooltip,
		type PopoverRootProps,
	} from "../../../../src/index.js";

	let { log = [], root = {} }: { log?: string[]; root?: Partial<PopoverRootProps> } = $props();

	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Popover.Root onOpenChange={told("popover")} {...root}>
		<Popover.Trigger id="trigger" openOnHover delay={0}><text>Filters</text></Popover.Trigger>
		<Popover.Portal>
			<Popover.Positioner align="start">
				<Popover.Popup id="popup" border width={24}>
					<Select.Root onOpenChange={told("select")}>
						<Select.Trigger id="size"><Select.Value placeholder="Size" /></Select.Trigger>
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup id="sizes">
									<Select.Item id="small" value="small"><text>Small</text></Select.Item>
									<Select.Item id="large" value="large"><text>Large</text></Select.Item>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
					<Combobox.Root onOpenChange={told("combobox")}>
						<Combobox.Input id="color" width={12} placeholder="Color" />
						<Combobox.Portal>
							<Combobox.Positioner>
								<Combobox.Popup id="colors">
									<Combobox.List>
										{#each ["Red", "Blue"] as color (color)}
											<Combobox.Item id={`color ${color}`} value={color}>
												<text>{color}</text>
											</Combobox.Item>
										{/each}
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
					<Menu.Root onOpenChange={told("menu")}>
						<Menu.Trigger id="more"><text>More</text></Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup id="actions">
									<Menu.Item id="reset"><text>Reset</text></Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<Tooltip.Root onOpenChange={told("tooltip")}>
						<Tooltip.Trigger id="help" delay={0}><text>Help</text></Tooltip.Trigger>
						<Tooltip.Portal>
							<Tooltip.Positioner side="right">
								<Tooltip.Popup id="tip"><text>What it does</text></Tooltip.Popup>
							</Tooltip.Positioner>
						</Tooltip.Portal>
					</Tooltip.Root>
					<Slider.Root defaultValue={20} onValueChange={(value) => void log.push(`${value}`)}>
						<Slider.Control id="slider" width={11} height={1}>
							<Slider.Track width="100%" height="100%">
								<Slider.Thumb id="thumb" />
							</Slider.Track>
						</Slider.Control>
					</Slider.Root>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
	<Button id="after" marginTop={14} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
