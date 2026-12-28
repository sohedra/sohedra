<!-- A combobox of cities in a form's field, its input beside or in the popup, and what happened. -->
<script lang="ts">
	import {
		Button,
		Combobox,
		type ComboboxRootProps,
		Field,
		type FieldRootProps,
		Form,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["Ankara", "Athens", "Berlin", "Bologna", "São Paulo"],
		isInside = false,
		isRemovable = false,
		keepMounted = false,
		field,
		...root
	}: {
		log?: string[];
		names?: string[];
		/** Whether the input is in the popup, which the trigger opens. */
		isInside?: boolean;
		/** Whether each item has a button in it. */
		isRemovable?: boolean;
		keepMounted?: boolean;
		field?: FieldRootProps;
	} & ComboboxRootProps<string, boolean> = $props();
</script>

{#snippet input()}
	<Combobox.Input id="input" placeholder="City" width={14} />
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Form onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}>
		<Field.Root name="city" {...field}>
			{#snippet children({ state })}
				<Combobox.Root
					items={names}
					onValueChange={(value: unknown, { reason }: { reason: string }) =>
						void log.push(`${JSON.stringify(value)}:${reason}`)}
					onOpenChange={(open: boolean, { reason }: { reason: string }) =>
						void log.push(`${open}:${reason}`)}
					{...root}
				>
					<Combobox.Label id="label"><text>City</text></Combobox.Label>
					<Combobox.InputGroup id="group">
						{#if !isInside}{@render input()}{/if}
						<Combobox.Trigger id="trigger">
							{#if isInside}<Combobox.Value id="value" placeholder="Pick one" />{/if}
							<Combobox.Icon id="icon" />
						</Combobox.Trigger>
						<Combobox.Clear id="clear" />
					</Combobox.InputGroup>
					<Combobox.Portal id="portal" {keepMounted}>
						<Combobox.Positioner id="positioner" align="start">
							<Combobox.Popup id="popup">
								{#if isInside}{@render input()}{/if}
								<Combobox.Status id="status"><text>Some cities</text></Combobox.Status>
								<Combobox.Empty id="empty"><text>No city</text></Combobox.Empty>
								<Combobox.List id="list" width={14}>
									<Combobox.Collection>
										{#snippet children(name: string)}
											<Combobox.Item value={name} disabled={name === "Athens"} id={name}>
												<text>{name}</text>
												<Combobox.ItemIndicator id={`${name}-on`}
													><text>*</text></Combobox.ItemIndicator
												>
												{#if isRemovable}<Button
														id={`remove ${name}`}
														onPress={() => void log.push(`remove ${name}`)}><text>[x]</text></Button
													>{/if}
											</Combobox.Item>
										{/snippet}
									</Combobox.Collection>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
				<text id="state"
					>{[state.focused && "focused", state.touched && "touched", state.dirty && "dirty"]
						.filter(Boolean)
						.join(" ") || "untouched"}</text
				>
				<Field.Error id="error" match="valueMissing">Pick a city</Field.Error>
			{/snippet}
		</Field.Root>
		<Button id="submit" type="submit"><text>Send</text></Button>
		<Button id="reset" type="reset"><text>Clear all</text></Button>
	</Form>
</box>
