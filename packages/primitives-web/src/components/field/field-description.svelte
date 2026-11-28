<!--
  @component
  A paragraph with additional information about the field. Renders a `<p>` element.
-->
<script lang="ts">
	import { fieldItemPartState } from "@sohedra/primitives-core/field";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		NULL_FIELD_ITEM,
		NULL_LABELABLE,
	} from "../../foundation/form/index.js";
	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldDescriptionProps } from "./field-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: FieldDescriptionProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const field = FieldRootContext.get("Field.Description");
	const item = FieldItemContext.getOr(NULL_FIELD_ITEM);
	const labelable = LabelableContext.getOr(NULL_LABELABLE);

	// 3. Shared behaviours
	// The control's `aria-describedby` names this id while the element is in the document: claimed
	// in effect timing, so the attribute appears after hydration. An empty id describes nothing.
	const message = {
		claim: (_token: object, messageId: string) => labelable.addMessageId(messageId),
	};
	const claimed = useClaimedId(message, () => ({ id, claimed: id !== "" }), {
		defaultId: sohedraId(uid),
	});
</script>

<Part
	tag="p"
	bind:ref
	state={fieldItemPartState(field.state, item)}
	attrs={fieldStateMapping}
	{...claimed.props}
	user={rest}
/>
