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

<view>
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
					<Autocomplete.Input data-testid="input" />
					<Autocomplete.Value data-testid="value" />
					<Autocomplete.Portal>
						<Autocomplete.Positioner data-testid="positioner" align="start">
							<Autocomplete.Popup data-testid="popup">
								<Autocomplete.List>
									<Autocomplete.Collection>
										{#snippet children(tag: string)}
											<Autocomplete.Item value={tag} data-testid={tag}
												><text>{tag}</text></Autocomplete.Item
											>
										{/snippet}
									</Autocomplete.Collection>
								</Autocomplete.List>
							</Autocomplete.Popup>
						</Autocomplete.Positioner>
					</Autocomplete.Portal>
				</Autocomplete.Root>
				<text data-testid="state">{state.dirty ? "dirty" : "clean"}</text>
				<Field.Error data-testid="error" match="valueMissing">Give a tag</Field.Error>
			{/snippet}
		</Field.Root>
		<Button data-testid="submit" type="submit"><text>Send</text></Button>
		<Button data-testid="reset" type="reset"><text>Clear</text></Button>
	</Form>
</view>
