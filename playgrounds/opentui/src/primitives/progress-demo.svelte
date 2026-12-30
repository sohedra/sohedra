<script lang="ts">
	import { Button } from "@sohedra/primitives-opentui/button";
	import { Meter } from "@sohedra/primitives-opentui/meter";
	import { Progress } from "@sohedra/primitives-opentui/progress";

	let value: number | null = $state(40);
</script>

<Progress.Root {value} width={30}>
	<Progress.Label><text>Upload</text></Progress.Label>
	<Progress.Track height={1} backgroundColor="#404040">
		<Progress.Indicator backgroundColor="#f97316" />
	</Progress.Track>
	<Progress.Value />
</Progress.Root>
<Button
	border
	focusedBorderColor="#FFFF00"
	alignSelf="flex-start"
	onPress={() => (value = value === null ? 0 : value >= 100 ? null : value + 20)}
	><text> Go on </text></Button
>
<Meter.Root value={1234.5} max={2000} format={{}} locale="en" width={30}>
	<Meter.Label><text>Storage, in GB</text></Meter.Label>
	<Meter.Track height={1} backgroundColor="#404040">
		<Meter.Indicator backgroundColor="#22c55e" />
	</Meter.Track>
	<Meter.Value />
</Meter.Root>
