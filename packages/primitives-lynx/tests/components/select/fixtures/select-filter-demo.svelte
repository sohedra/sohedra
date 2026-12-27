<!-- A select of food in groups with a search field, in a form, and what happened. -->
<script lang="ts">
	import {
		Form,
		Select,
		type SelectFilterProviderProps,
		type SelectRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		provider = {},
		...root
	}: {
		log?: string[];
		provider?: SelectFilterProviderProps;
	} & SelectRootProps<string, boolean> = $props();

	const groups = [
		{ name: "Fruit", items: ["Apple", "Banana", "Açaí"] },
		{ name: "Vegetables", items: ["Beet", "Carrot"] },
	];
	const items = groups.flatMap((group) => group.items.map((label) => ({ value: label, label })));
</script>

<view>
	<Form onFormSubmit={() => void log.push("submit")}>
		<Select.FilterProvider
			onValueChange={(query, { reason }) => void log.push(`"${query}":${reason}`)}
			{...provider}
		>
			<Select.Root
				{items}
				onValueChange={(value: unknown, { reason }: { reason: string }) =>
					void log.push(`${JSON.stringify(value)}:${reason}`)}
				onOpenChange={(open: boolean, { reason }: { reason: string }) =>
					void log.push(`${open}:${reason}`)}
				{...root}
			>
				<Select.Trigger data-testid="trigger"
					><Select.Value data-testid="value" placeholder="Food" /></Select.Trigger
				>
				<Select.Portal>
					<Select.Positioner data-testid="positioner" align="start">
						<Select.Popup data-testid="popup">
							<Select.Input data-testid="input" />
							<Select.Clear data-testid="clear"><text>x</text></Select.Clear>
							<Select.Empty data-testid="empty"><text>Nothing</text></Select.Empty>
							<Select.List data-testid="list">
								{#each groups as group (group.name)}
									<Select.Group data-testid={group.name}>
										<Select.GroupLabel><text>{group.name}</text></Select.GroupLabel>
										{#each group.items as name (name)}
											<Select.Item value={name} data-testid={name}>
												<Select.ItemText>{name}</Select.ItemText>
											</Select.Item>
										{/each}
									</Select.Group>
								{/each}
							</Select.List>
						</Select.Popup>
					</Select.Positioner>
				</Select.Portal>
			</Select.Root>
		</Select.FilterProvider>
	</Form>
</view>
