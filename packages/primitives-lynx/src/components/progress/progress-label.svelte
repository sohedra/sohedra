<!--
  @component
  A label for the progress bar. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressLabelProps } from "./progress-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: ProgressLabelProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Label");

	// 4. Own wiring
	// The progress bar's label id names this part while it is mounted.
	$effect(() => progress.labelId.claim({}, id));
</script>

<Part bind:ref state={progress.state} attrs={progressStateMapping} {id} user={rest} />
