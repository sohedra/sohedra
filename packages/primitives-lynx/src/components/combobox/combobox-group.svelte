<!--
  @component
  Groups related items with the corresponding label. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { ComboboxGroupState } from "./combobox-types.js";

	const STATE: ComboboxGroupState = {};
</script>

<script lang="ts">
	import { ComboboxGroupStore } from "@sohedra/primitives-core/combobox";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { ComboboxGroupContext } from "./combobox-context.js";
	import type { ComboboxGroupProps } from "./combobox-types.js";

	// 1. Props
	let { items, ref = $bindable(null), ...rest }: ComboboxGroupProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const group = new ComboboxGroupStore(() => ({ items }), { labelId: sohedraId(uid, "label") });
	group.connect();
	ComboboxGroupContext.set(group);
</script>

<Part bind:ref state={STATE} user={rest} />
