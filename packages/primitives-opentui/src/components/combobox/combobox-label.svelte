<!--
  @component
  A label for the combobox. A press on it puts focus on the trigger, or on an input that is no part of the popup. Renders a `<box>` element.
-->
<script lang="ts">
	import { labelPress } from "../../foundation/button/index.js";
	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxLabelProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxLabelProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Label");

	// 4. Own wiring
	const { focus } = usePlatform();
	const onMouseDown = labelPress(() => {
		if (combobox.focusElement) {
			focus.focus(combobox.focusElement);
		}
	});
</script>

<Part bind:ref state={combobox.field.state} {onMouseDown} user={rest} />
