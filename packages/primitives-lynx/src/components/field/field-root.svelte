<!--
  @component
  Groups all parts of the field. Renders a `<view>` element.
-->
<script lang="ts">
	import { FieldStore } from "@sohedra/primitives-core/field";
	import {
		createLogicalValiditySource,
		LabelableStore,
	} from "@sohedra/primitives-core/foundation/form";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldRootProps } from "./field-types.js";

	// 1. Props
	let {
		disabled,
		name,
		validate: validateProp,
		validationMode,
		validationDebounceTime,
		invalid,
		dirty,
		touched,
		ref = $bindable(null),
		...rest
	}: FieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const field: FieldStore<LynxTypes> = new FieldStore<LynxTypes>(
		() => ({
			disabled,
			name,
			validate: validateProp,
			validationMode,
			validationDebounceTime,
			invalid,
			dirty,
			touched,
		}),
		{
			fieldset: FieldsetRootContext.current(),
			form: FormContext.current(),
			validitySource: createLogicalValiditySource(() => field.registrations),
			platform: lynxPlatform,
		},
	);
	field.connect();
	FieldRootContext.set(field);
	const labelable = new LabelableStore({
		defaultId: sohedraId(uid),
		parent: LabelableContext.current(),
	});
	labelable.connect();
	LabelableContext.set(labelable);

	// 4. Own wiring
	/** Validates the field. */
	export function validate(): void {
		field.validate();
	}
</script>

<Part bind:ref state={field.state} attrs={fieldStateMapping} user={rest} />
