<!--
  @component
  Groups related items with the corresponding label. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ComboboxGroupState } from "./combobox-types.js";

	const STATE: ComboboxGroupState = {};
</script>

<script lang="ts">
	import { ComboboxGroupStore } from "@sohedra/primitives-core/combobox";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxGroupContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxGroupProps } from "./combobox-types.js";

	// 1. Props
	let { items, ref = $bindable(null), ...rest }: ComboboxGroupProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Group");
	const group = new ComboboxGroupStore(() => ({ items }), { labelId: sohedraId(uid, "label") });
	group.connect();
	ComboboxGroupContext.set(group);
</script>

<!-- `group` isn't a valid child of `grid`, and a `row` must be owned by a `rowgroup`. -->
<Part
	tag="div"
	bind:ref
	state={STATE}
	role={combobox.grid ? "rowgroup" : "group"}
	aria-labelledby={group.labelClaim.current}
	user={rest}
/>
