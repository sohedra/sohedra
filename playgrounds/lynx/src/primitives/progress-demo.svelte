<script lang="ts">
	import { Button } from "@sohedra/primitives-lynx/button";
	import { Meter } from "@sohedra/primitives-lynx/meter";
	import { Progress } from "@sohedra/primitives-lynx/progress";

	let value: number | null = $state(40);
	const track = "margin: 8px 0; height: 8px; border-radius: 4px; background-color: #e5e5e5";
	const bar = "border-radius: 4px; background-color:";
	const button = "margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #ff3e00";
</script>

<Progress.Root {value} accessibility-label="Upload">
	<Progress.Label><text accessibility-element={false}>Upload</text></Progress.Label>
	<Progress.Track style={track}><Progress.Indicator style={`${bar} #ff3e00`} /></Progress.Track>
	<Progress.Value />
</Progress.Root>
<Button
	style={button}
	ontap={() => (value = value === null ? 0 : value >= 100 ? null : value + 20)}
>
	<text style="color: #ffffff">Go on</text>
</Button>
<Meter.Root
	value={1234.5}
	max={2000}
	format={{}}
	accessibility-label="Storage"
	style="margin-top: 32px"
>
	<Meter.Label><text accessibility-element={false}>Storage, in GB</text></Meter.Label>
	<Meter.Track style={track}><Meter.Indicator style={`${bar} #15803d`} /></Meter.Track>
	<Meter.Value />
</Meter.Root>
