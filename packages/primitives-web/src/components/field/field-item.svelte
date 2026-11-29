<!--
  @component
  Groups individual items in a checkbox group or radio group with a label and description.
  Renders a `<div>` element.
-->
<script lang="ts">
	import { FieldItemStore } from "@sohedra/primitives-core/field";
	import { LabelableStore } from "@sohedra/primitives-core/foundation/form";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldItemProps } from "./field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: FieldItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const item = new FieldItemStore<WebTypes>(() => ({ disabled }), {
		field: FieldRootContext.get("Field.Item"),
	});
	FieldItemContext.set(item);
	const labelable = new LabelableStore({
		defaultId: sohedraId(uid),
		parent: LabelableContext.getOr(NULL_LABELABLE),
		reserved: {
			label: sohedraId(uid, "label"),
			description: sohedraId(uid, "description"),
			error: sohedraId(uid, "error"),
		},
	});
	labelable.connect();
	LabelableContext.set(labelable);
</script>

<Part tag="div" bind:ref state={item.state} attrs={fieldStateMapping} user={rest} />
