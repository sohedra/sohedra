<!-- Labels beside and around the controls they are for, as an app lays them out. -->
<script lang="ts">
	import {
		Button,
		Checkbox,
		CheckboxGroup,
		Field,
		Switch,
		type FieldItemProps,
		type FieldLabelProps,
	} from "../../../../src/index.js";
	import { stateWords } from "../../../kit/kit-field.js";

	let {
		log = [],
		disabled = false,
		scrolls = false,
		label = {},
		item = {},
	}: {
		log?: string[];
		/** Whether the text field is disabled. */
		disabled?: boolean;
		/** Whether the text field is in a scrollbox. */
		scrolls?: boolean;
		/** The text field's label. */
		label?: Partial<FieldLabelProps>;
		/** The item of the first checkbox. */
		item?: Partial<FieldItemProps>;
	} = $props();
</script>

{#snippet name()}
	<Field.Root>
		<Field.Label id="name label" {...label}><text>Name</text></Field.Label>
		<Field.Control id="name" width={12} defaultValue="Ada" {disabled} />
	</Field.Root>
{/snippet}

{#if scrolls}
	<scrollbox height={4}>{@render name()}</scrollbox>
{:else}
	{@render name()}
{/if}
<Field.Root>
	<Field.Label id="switch label" flexDirection="row" gap={1}>
		<text>Updates</text>
		<Switch.Root id="switch" onCheckedChange={(checked) => void log.push(String(checked))}>
			<Switch.Thumb><text>o</text></Switch.Thumb>
		</Switch.Root>
		<Button id="why" onPress={() => void log.push("why")}><text>?</text></Button>
	</Field.Label>
</Field.Root>
<Field.Root>
	<CheckboxGroup>
		{#each ["daily", "weekly"] as time (time)}
			<Field.Item {...time === "daily" ? item : {}}>
				{#snippet children({ state })}
					<Field.Label id={`${time} label`}>
						{#snippet children({ state })}
							<text>{time} {stateWords(state)}</text>
						{/snippet}
					</Field.Label>
					<Checkbox.Root value={time} onCheckedChange={() => void log.push(time)}>
						<text>o</text>
					</Checkbox.Root>
					<Field.Description id={`${time} description`}>
						{#snippet children({ state })}
							<text>{stateWords(state)}</text>
						{/snippet}
					</Field.Description>
					{#if time === "daily"}<text id="item says">{stateWords(state)}</text>{/if}
				{/snippet}
			</Field.Item>
		{/each}
	</CheckboxGroup>
</Field.Root>
