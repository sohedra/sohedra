import type { CollapsibleTriggerView } from "@sohedra/primitives-core/collapsible";
import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";

import { useButton, type PressEvent } from "../../foundation/button/index.js";
import type { LynxTypes } from "../../foundation/kernel/index.js";
import type { CollapsibleRootChangeEventDetails, CollapsibleToggle } from "./collapsible-types.js";

/**
 * A collapsible's trigger (Collapsible.Trigger, Accordion.Trigger): a button whose press opens or
 * closes the panel.
 */
export function useCollapsibleToggle(
	trigger: CollapsibleTriggerView<LynxTypes>,
): CollapsibleToggle {
	const button = useButton(() => ({ disabled: trigger.disabled }));
	function ontap(event: PressEvent) {
		const details: CollapsibleRootChangeEventDetails = createChangeEventDetails<
			typeof REASONS.triggerPress,
			{},
			LynxTypes
		>(REASONS.triggerPress, event, undefined, {});
		trigger.toggle(details);
	}
	return { props: { ontap }, after: button.after };
}
