<!-- An autocomplete of tags in a form's field, and what happened. -->
<script lang="ts">
	import {
		Autocomplete,
		type AutocompleteRootProps,
		Button,
		Field,
		Form,
	} from "../../../../src/index.js";

	let { log = [], ...root }: { log?: string[] } & AutocompleteRootProps<string> = $props();

	const tags = ["feature", "fix", "docs", "test"];
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Form onFormSubmit={(values: object) => void log.push(`submit:${JSON.stringify(values)}`)}>
		<Field.Root name="tag">
			{#snippet children({ state })}
				<Autocomplete.Root
					items={tags}
					onValueChange={(value: string, { reason }: { reason: string }) =>
						void log.push(`"${value}":${reason}`)}
					onOpenChange={(open: boolean, { reason }: { reason: string }) =>
						void log.push(`${open}:${reason}`)}
					{...root}
				>
					<Autocomplete.Input id="input" width={14} />
					<Autocomplete.Value id="value" />
					<Autocomplete.Portal>
						<Autocomplete.Positioner id="positioner" align="start">
							<Autocomplete.Popup id="popup">
								<Autocomplete.List width={14}>
									<Autocomplete.Collection>
										{#snippet children(tag: string)}
											<Autocomplete.Item value={tag} id={tag}><text>{tag}</text></Autocomplete.Item>
										{/snippet}
									</Autocomplete.Collection>
								</Autocomplete.List>
							</Autocomplete.Popup>
						</Autocomplete.Positioner>
					</Autocomplete.Portal>
				</Autocomplete.Root>
				<text id="state">{state.dirty ? "dirty" : "clean"}</text>
				<Field.Error id="error" match="valueMissing">Give a tag</Field.Error>
			{/snippet}
		</Field.Root>
		<Button id="submit" type="submit"><text>Send</text></Button>
		<Button id="reset" type="reset"><text>Clear</text></Button>
	</Form>
</box>
