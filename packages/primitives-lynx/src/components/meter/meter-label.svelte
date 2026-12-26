<!--
  @component
  A label for the meter. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterLabelProps } from "./meter-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: MeterLabelProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Label");

	// 4. Own wiring
	// The meter's label id names this part while it is mounted.
	$effect(() => meter.labelId.claim({}, id));
</script>

<Part bind:ref state={meter.state} {id} user={rest} />
