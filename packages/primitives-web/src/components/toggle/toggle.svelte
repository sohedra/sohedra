<!--
  @component
  A two-state button that can be on or off. Renders a `<button>` element.
-->
<script lang="ts" generics="Value extends string = string">
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ToggleStore } from "@sohedra/primitives-core/toggle";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		createChangeEventDetails,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { ToggleGroupContext } from "../toggle-group/toggle-group-context.js";
	import type { ToggleProps } from "./toggle-types.js";

	// 1. Props
	let {
		pressed = $bindable(),
		defaultPressed,
		onPressedChange,
		disabled,
		nativeButton = true,
		value,
		// A toggle never takes part in a form.
		form: _form,
		type: _type,
		ref = $bindable(null),
		...rest
	}: ToggleProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const group = ToggleGroupContext.getOr(null);
	const roving = CompositeRootContext.getOr(null);
	const toggle = new ToggleStore<WebTypes>(
		() => ({ defaultPressed, onPressedChange, disabled, value }),
		{
			pressed: bound(
				() => pressed,
				(next) => (pressed = next),
			),
			group,
			roving,
			fallbackValue: sohedraId(uid),
		},
	);
	toggle.connect();

	// 3. Shared behaviours
	// A toggle in a group is an item of its roving tab stop: the group's, or its toolbar's.
	const item = roving && toggle.entry ? useRovingFocusItem({ roving, entry: toggle.entry }) : null;
	const button = useButton(() => ({ disabled: toggle.disabled, native: nativeButton }));

	// 4. Own wiring
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		toggle.toggle(createChangeEventDetails(REASONS.none, event));
	};

	// The roving item's tab stop and focus tracking come first, then the toggle's own press.
	const own = $derived(mergePropsN([item?.props, { onclick }]));
</script>

<Part
	tag="button"
	bind:ref
	state={toggle.state}
	aria-pressed={toggle.pressed}
	{...own}
	user={rest}
	after={button.after}
/>
