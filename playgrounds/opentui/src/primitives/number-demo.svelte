<script lang="ts">
	import { NumberField } from "@sohedra/primitives-opentui/number-field";

	let guests: number | null | undefined = $state(2);
</script>

<NumberField.Root bind:value={guests} min={1} max={30}>
	<NumberField.ScrubArea><text>Guests, drag to change</text></NumberField.ScrubArea>
	<NumberField.Group flexDirection="row" gap={1}>
		<NumberField.Decrement><text>[-]</text></NumberField.Decrement>
		<NumberField.Input width={6} />
		<NumberField.Increment><text>[+]</text></NumberField.Increment>
	</NumberField.Group>
</NumberField.Root>
<text>{guests ?? "–"} guests</text>
