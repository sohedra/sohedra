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
		found = [],
		isInRow = false,
		...root
	}: {
		log?: string[];
		provider?: SelectFilterProviderProps;
		/** Fruit that a search brings, a moment after something is typed. */
		found?: string[];
		/** Whether Clear is beside the input. */
		isInRow?: boolean;
	} & SelectRootProps<string, boolean> = $props();

	let arrived: string[] = $state([]);
	const groups = $derived([
		{ name: "Fruit", items: ["Apple", "Banana", "Açaí", ...arrived] },
		{ name: "Vegetables", items: ["Beet", "Carrot"] },
	]);
	const items = $derived(
		groups.flatMap((group) => group.items.map((label) => ({ value: label, label }))),
	);
	function typed(query: string, { reason }: { reason: string }) {
		log.push(`"${query}":${reason}`);
		if (reason === "input-change") setTimeout(() => (arrived = found));
	}
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Form onFormSubmit={() => void log.push("submit")}>
		<Select.FilterProvider onValueChange={typed} {...provider}>
			<Select.Root
				{items}
				onValueChange={(value: unknown, { reason }: { reason: string }) =>
					void log.push(`${JSON.stringify(value)}:${reason}`)}
				onOpenChange={(open: boolean, { reason }: { reason: string }) =>
					void log.push(`${open}:${reason}`)}
				{...root}
			>
				<Select.Trigger id="trigger"><Select.Value id="value" placeholder="Food" /></Select.Trigger>
				<Select.Portal>
					<Select.Positioner id="positioner" align="start">
						<Select.Popup id="popup">
							<box flexDirection={isInRow ? "row" : "column"}>
								<Select.Input id="input" width={12} />
								<Select.Clear id="clear"><text>x</text></Select.Clear>
							</box>
							<Select.Empty id="empty"><text>Nothing</text></Select.Empty>
							<Select.List id="list" width={12}>
								{#each groups as group (group.name)}
									<Select.Group id={group.name}>
										<Select.GroupLabel><text>{group.name}</text></Select.GroupLabel>
										{#each group.items as name (name)}
											<Select.Item value={name} id={name}>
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
</box>
