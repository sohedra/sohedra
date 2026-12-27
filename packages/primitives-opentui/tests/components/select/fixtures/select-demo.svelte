<!-- A select of fruit in a form's field, and what happened. -->
<script lang="ts">
	import { Button, Field, Form, Select, type SelectRootProps } from "../../../../src/index.js";

	let {
		log = [],
		names = ["Apple", "Banana", "Cherry", "Date"],
		isNamed = true,
		finalFocus,
		...root
	}: {
		log?: string[];
		names?: string[];
		/** Whether the select knows the names of its values. */
		isNamed?: boolean;
		finalFocus?: boolean;
	} & SelectRootProps<string, boolean> = $props();

	const valueOf = (name: string) => name.toLowerCase();
	const items = $derived(names.map((name) => ({ value: valueOf(name), label: name })));
</script>

<box width="100%" height="100%" alignItems="flex-start">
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
					<Select.Label id="label"><text>Fruit</text></Select.Label>
					<Select.Trigger id="trigger">
						<Select.Value id="value" placeholder="Pick one" />
						<Select.Icon id="icon" />
					</Select.Trigger>
					<Select.Portal>
						<Select.Backdrop id="backdrop" />
						<Select.Positioner id="positioner" align="start">
							<Select.Popup id="popup" {finalFocus}>
								<Select.List id="list" width={12}>
									{#each names as name (name)}
										<Select.Item
											value={valueOf(name)}
											disabled={name === "Cherry"}
											id={valueOf(name)}
										>
											<Select.ItemIndicator id={`${valueOf(name)}-on`}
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
				<text id="state"
					>{[state.focused && "focused", state.touched && "touched", state.dirty && "dirty"]
						.filter(Boolean)
						.join(" ") || "untouched"}</text
				>
				<Field.Error id="error" match="valueMissing">Pick a fruit</Field.Error>
			{/snippet}
		</Field.Root>
		<Button id="submit" type="submit"><text>Send</text></Button>
		<Button id="reset" type="reset"><text>Clear</text></Button>
	</Form>
</box>
