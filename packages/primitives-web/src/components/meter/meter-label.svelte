<!--
  @component
  An accessible label for the meter. Renders a `<span>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { MeterRootContext } from "./meter-context.js";
	import type { MeterLabelProps } from "./meter-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: MeterLabelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const meter = MeterRootContext.get("Meter.Label");

	// 3. Shared behaviours
	// The meter's `aria-labelledby` names this id while the element is in the document: claimed in
	// effect timing, so the attribute appears after hydration and never names a missing label.
	const claimed = useClaimedId(meter.labelId, () => ({ id }), { defaultId: sohedraId(uid) });
</script>

<Part tag="span" bind:ref state={meter.state} {...claimed.props} role="presentation" user={rest} />
