<script lang="ts">
	import { NumberField } from "@sohedra/primitives-lynx/number-field";

	let guests: number | null | undefined = $state(2);
	let amount: number | null | undefined = $state(1250.5);
	const group =
		"display: flex; flex-direction: row; align-items: center; border: 1px solid #a3a3a3; border-radius: 8px";
	const button = "padding: 12px 18px; background-color: #f5f5f5";
	const input = "width: 110px; height: 44px; padding: 0 12px; text-align: center";
</script>

{#snippet parts(label: string)}
	<NumberField.ScrubArea style="padding: 6px 0">
		<text>{label}, drag to change</text>
	</NumberField.ScrubArea>
	<NumberField.Group style={group}>
		<NumberField.Decrement style={button}><text>−</text></NumberField.Decrement>
		<NumberField.Input style={input} accessibility-label={label} />
		<NumberField.Increment style={button}><text>+</text></NumberField.Increment>
	</NumberField.Group>
{/snippet}

<NumberField.Root
	bind:value={guests}
	min={1}
	max={30}
	format={{ maximumFractionDigits: 0 }}
	style="margin-bottom: 24px; width: 220px"
>
	{@render parts("Guests")}
</NumberField.Root>
<NumberField.Root bind:value={amount} step={0.5} style="width: 220px">
	{@render parts("Amount")}
</NumberField.Root>
<text style="margin-top: 12px">{guests ?? "–"} guests, {amount ?? "–"}</text>
