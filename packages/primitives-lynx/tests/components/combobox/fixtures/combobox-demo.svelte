<!-- A combobox of cities in a form's field, its input beside or in the popup, and what happened. -->
<script lang="ts">
	import {
		Button,
		type ButtonProps,
		Combobox,
		type ComboboxRootProps,
		Field,
		type FieldRootProps,
		Form,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["Ankara", "Athens", "Berlin", "Bologna", "São Paulo"],
		isInside = false,
		remove,
		field,
		...root
	}: {
		log?: string[];
		names?: string[];
		/** Whether the input is in the popup, which the trigger opens. */
		isInside?: boolean;
		/** Each item has a button that removes it, in the way the app gives here. */
		remove?: (name: string) => ButtonProps;
		field?: FieldRootProps;
	} & ComboboxRootProps<string, boolean> = $props();
</script>

{#snippet input()}
	<Combobox.Input data-testid="input" placeholder="City" />
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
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
					<Combobox.Label data-testid="label"><text>City</text></Combobox.Label>
					<Combobox.InputGroup data-testid="group">
						{#if !isInside}{@render input()}{/if}
						<Combobox.Trigger data-testid="trigger">
							{#if isInside}<Combobox.Value data-testid="value" placeholder="Pick one" />{/if}
							<Combobox.Icon data-testid="icon" />
						</Combobox.Trigger>
						<Combobox.Clear data-testid="clear" />
					</Combobox.InputGroup>
					<Combobox.Portal data-testid="portal">
						<Combobox.Positioner data-testid="positioner" align="start">
							<Combobox.Popup data-testid="popup">
								{#if isInside}{@render input()}{/if}
								<Combobox.Status data-testid="status"><text>Some cities</text></Combobox.Status>
								<Combobox.Empty data-testid="empty"><text>No city</text></Combobox.Empty>
								<Combobox.List data-testid="list">
									<Combobox.Collection>
										{#snippet children(name: string)}
											<Combobox.Item value={name} disabled={name === "Athens"} data-testid={name}>
												<text>{name}</text>
												<Combobox.ItemIndicator data-testid={`${name}-on`}
													><text>*</text></Combobox.ItemIndicator
												>
												{#if remove}
													<Button data-testid={`remove ${name}`} {...remove(name)}
														><text>×</text></Button
													>
												{/if}
											</Combobox.Item>
										{/snippet}
									</Combobox.Collection>
								</Combobox.List>
							</Combobox.Popup>
						</Combobox.Positioner>
					</Combobox.Portal>
				</Combobox.Root>
				<text data-testid="state"
					>{[state.focused && "focused", state.touched && "touched", state.dirty && "dirty"]
						.filter(Boolean)
						.join(" ") || "untouched"}</text
				>
				<Field.Error data-testid="error" match="valueMissing">Pick a city</Field.Error>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear all</text></Button>
	</Form>
</scroll-view>
