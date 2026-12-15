<!--
  @component
  Represents the switch itself. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import {
		NULL_FIELD,
		NULL_FIELDSET,
		NULL_LABELABLE,
		type FieldRootView,
	} from "@sohedra/primitives-core/foundation/form";
	import {
		bound,
		createChangeEventDetails,
		REASONS,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { SwitchStore } from "@sohedra/primitives-core/switch";

	import { useButton } from "../../foundation/button/index.js";
	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { SwitchRootContext } from "./switch-context.js";
	import type { SwitchRootChangeEventDetails, SwitchRootProps } from "./switch-types.js";

	// 1. Props
	let {
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled,
		readOnly,
		required,
		children,
		...rest
	}: SwitchRootProps = $props();

	// 2. Store and context
	const sw = new SwitchStore<OpenTUITypes>(
		() => ({
			defaultChecked,
			onCheckedChange,
			disabled,
			readOnly,
			required,
			name: undefined,
			uncheckedValue: undefined,
		}),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			// A terminal has no Field; core's null field holds no element, so it is the terminal's too.
			field: NULL_FIELD as FieldRootView<OpenTUITypes>,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
		},
	);
	sw.connect();
	SwitchRootContext.set(sw);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: sw.disabled, onPress: toggle }));

	// 4. Own wiring
	function toggle(event: KeyEvent | MouseEvent) {
		const details: SwitchRootChangeEventDetails = createChangeEventDetails<
			typeof REASONS.none,
			{},
			OpenTUITypes
		>(REASONS.none, event, undefined, {});
		sw.toggle(details);
	}
</script>

<box {...rest} {...button.props}>{@render children?.({ state: sw.state })}</box>
