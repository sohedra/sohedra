<!-- A select whose popup has controls with keys of their own above its items. -->
<script lang="ts">
	import {
		Input,
		NumberField,
		OTPField,
		Select,
		Toggle,
		ToggleGroup,
	} from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Select.Root onValueChange={(value) => void log.push(String(value))}>
	<Select.Trigger id="trigger"><Select.Value placeholder="Any" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup id="popup">
				<ToggleGroup orientation="vertical">
					<Toggle id="new" value="new"><text>New</text></Toggle>
					<Toggle id="old" value="old"><text>Old</text></Toggle>
				</ToggleGroup>
				<NumberField.Root defaultValue={5}>
					<NumberField.Input id="amount" width={4} />
				</NumberField.Root>
				<OTPField.Root id="code" length={2} defaultValue="12" validationType="alphanumeric">
					<OTPField.Input id="first digit" />
					<OTPField.Input id="last digit" />
				</OTPField.Root>
				<Input id="note" width={8} />
				{#each ["Name", "Size"] as name (name)}
					<Select.Item id={`item ${name}`} value={name} label={name}>
						{#snippet children({ state })}
							<text>{state.highlighted ? "› " : "  "}{name}</text>
						{/snippet}
					</Select.Item>
				{/each}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
