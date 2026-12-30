<!--
  @component
  Groups individual items in a checkbox group or radio group with a label and description. Renders a
  `<box>` element.
-->
<script lang="ts">
	import { FieldItemStore } from "@sohedra/primitives-core/field";
	import { LabelableStore } from "@sohedra/primitives-core/foundation/form";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import type { FieldItemProps } from "./field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: FieldItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const item = new FieldItemStore<OpenTUITypes>(() => ({ disabled }), {
		field: FieldRootContext.get("Field.Item"),
	});
	FieldItemContext.set(item);
	const labelable = new LabelableStore({
		defaultId: sohedraId(uid),
		parent: LabelableContext.current(),
	});
	labelable.connect();
	LabelableContext.set(labelable);
</script>

<Part bind:ref state={item.state} user={rest} />
