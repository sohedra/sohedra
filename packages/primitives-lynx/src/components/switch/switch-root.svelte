<!--
  @component
  Represents the switch itself. Renders a `<view>` element.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { SwitchStore } from "@sohedra/primitives-core/switch";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { switchStateMapping } from "./switch-attributes.js";
	import { SwitchRootContext } from "./switch-context.js";
	import type { SwitchRootProps } from "./switch-types.js";

	// 1. Props
	let {
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled,
		readOnly,
		required,
		name,
		ref = $bindable(null),
		...rest
	}: SwitchRootProps = $props();

	// 2. Store and context
	const sw = new SwitchStore<LynxTypes>(
		() => ({
			defaultChecked,
			onCheckedChange,
			disabled,
			readOnly,
			required,
			name: name ?? undefined,
			uncheckedValue: undefined,
		}),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
		},
	);
	sw.connect();
	SwitchRootContext.set(sw);

	// 3. Shared behaviours
	const control = useCheckedControl(sw);
</script>

<Part
	bind:ref
	state={sw.state}
	attrs={switchStateMapping}
	accessibility-role-description="switch"
	{...control.props}
	user={rest}
	after={control.after}
/>
