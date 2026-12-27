<!-- A select of fruit in a form's field, and what happened. -->
<script lang="ts">
	import {
		Button,
		Field,
		Form,
		keepPage,
		Select,
		type SelectRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["Apple", "Banana", "Cherry", "Date"],
		isNamed = true,
		...root
	}: {
		log?: string[];
		names?: string[];
		/** Whether the select knows the names of its values. */
		isNamed?: boolean;
	} & SelectRootProps<string, boolean> = $props();

	const valueOf = (name: string) => name.toLowerCase();
	const items = $derived(names.map((name) => ({ value: valueOf(name), label: name })));
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Form onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}>
		<Field.Root name="fruit">
			{#snippet children({ state })}
				<Select.Root
					items={isNamed ? items : undefined}
					onValueChange={(value: unknown, { reason }: { reason: string }) =>
						void log.push(`${JSON.stringify(value)}:${reason}`)}
					onOpenChange={(open: boolean, { reason }: { reason: string }) =>
						void log.push(`${open}:${reason}`)}
					{...root}
				>
					<Select.Label data-testid="label"><text>Fruit</text></Select.Label>
					<Select.Trigger data-testid="trigger">
						<Select.Value data-testid="value" placeholder="Pick one" />
						<Select.Icon data-testid="icon" />
					</Select.Trigger>
					<Select.Portal>
						<Select.Backdrop data-testid="backdrop" />
						<Select.Positioner data-testid="positioner" align="start">
							<Select.Popup data-testid="popup">
								<Select.List data-testid="list">
									{#each names as name (name)}
										<Select.Item
											value={valueOf(name)}
											label={name}
											disabled={name === "Cherry"}
											data-testid={valueOf(name)}
										>
											<Select.ItemIndicator data-testid={`${valueOf(name)}-on`}
												><text>*</text></Select.ItemIndicator
											>
											<Select.ItemText>{name}</Select.ItemText>
										</Select.Item>
									{/each}
								</Select.List>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
				<text data-testid="state"
					>{[state.touched && "touched", state.dirty && "dirty"].filter(Boolean).join(" ") ||
						"untouched"}</text
				>
				<Field.Error data-testid="error" match="valueMissing">Pick a fruit</Field.Error>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
</scroll-view>
