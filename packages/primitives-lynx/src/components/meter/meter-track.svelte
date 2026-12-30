<!--
  @component
  Contains the meter indicator. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterTrackProps } from "./meter-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MeterTrackProps = $props();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Track");
</script>

<Part bind:ref state={meter.state} user={rest} />
