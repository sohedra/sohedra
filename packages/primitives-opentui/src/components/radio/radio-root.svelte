<!--
  @component
  Represents the radio button itself. Renders a `<box>` element.
-->
<script lang="ts" generics="Value = unknown">
	import type { KeyEvent } from "@opentui/core";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { RadioStore } from "@sohedra/primitives-core/radio";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { readMove } from "../../foundation/move/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { RadioGroupContext } from "../radio-group/radio-group-context.js";
	import { RadioRootContext } from "./radio-context.js";
	import type { RadioRootProps } from "./radio-types.js";

	// 1. Props
	let {
		value,
		disabled,
		readOnly,
		required,
		ref = $bindable(null),
		...rest
	}: RadioRootProps<Value> = $props();

	// 2. Store and context
	const group = RadioGroupContext.getOr(null);
	const labelable = LabelableContext.current();
	const radio = new RadioStore<OpenTUITypes, Value>(
		() => ({ value, disabled, readOnly, required }),
		{
			field: FieldRootContext.current(),
			fieldItem: FieldItemContext.current(),
			group,
			labelable,
		},
	);
	radio.connect();
	RadioRootContext.set(radio);

	// 3. Shared behaviours
	const control = useCheckedControl(radio, () => ({
		isRadio: true,
		// Any of a group's radios answers for the group.
		missing: radio.required && !(group ? group.hasCheckedRadio() : radio.checked),
		ownsLabel: group?.labelable !== labelable,
	}));
	const item =
		group && radio.entry
			? useRovingFocusItem({ roving: group.roving, entry: radio.entry }, () => ({
					disabled: radio.disabled,
					unfocusable: radio.disabled,
					label: undefined,
					active: radio.active,
				}))
			: null;

	// 4. Own wiring
	const { events } = usePlatform();

	// Before the roving key handler moves focus: the radio it reaches selects itself. A radio is
	// selected by Space alone.
	function onKeyDown(event: KeyEvent) {
		if (readMove(event)) {
			group?.arrowKeyDown();
		}
		if (readPressKey(event) === "enter") {
			makeEventPreventable(event).preventSohedraHandler();
		}
	}

	// After it: a key that moved nothing must not choose the radio that takes focus next.
	const onKeyMoved = () => group?.selectedOnFocus();

	// An arrow key moved focus here: the radio selects itself.
	function onFocus() {
		if (!radio.focusIn(false)) return;
		const details = createChangeEventDetails<typeof REASONS.none, {}, OpenTUITypes>(
			REASONS.none,
			events.none(),
			undefined,
			{},
		);
		radio.setChecked(true, details);
	}

	/** The group looks at its radios for the one that is checked. */
	const attachToGroup = (element: OpenTUIElement) => untrack(() => radio.addInput(element));

	const own = mergePropsN([
		{ onKeyDown: onKeyMoved },
		item ? { ...item.props, ...attachmentProps(item.attach, attachToGroup) } : undefined,
		{ onKeyDown, onFocus },
		control.props,
	]);
</script>

<Part bind:ref state={radio.state} {...own} user={rest} after={control.after} />
