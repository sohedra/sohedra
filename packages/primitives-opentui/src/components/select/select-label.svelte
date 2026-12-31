<!--
  @component
  A label for the select. A press on it puts focus on the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import { labelPress } from "../../foundation/button/index.js";
	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");

	// 4. Own wiring
	const { focus } = usePlatform();
	const onMouseDown = labelPress(() => {
		if (select.triggerElement) {
			focus.focus(select.triggerElement);
		}
	});
</script>

<Part bind:ref state={select.field.state} {onMouseDown} user={rest} />
