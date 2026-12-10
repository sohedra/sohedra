import CollapsiblePanel from "./collapsible-panel.svelte";
import CollapsibleRoot from "./collapsible-root.svelte";
import CollapsibleTrigger from "./collapsible-trigger.svelte";
import type {
	CollapsiblePanelProps,
	CollapsiblePanelState,
	CollapsibleRootChangeEventDetails,
	CollapsibleRootChangeEventReason,
	CollapsibleRootProps,
	CollapsibleRootState,
	CollapsibleTriggerProps,
	CollapsibleTriggerState,
} from "./collapsible-types.js";

/** Groups all parts of the collapsible. Renders a `<div>` element. */
export const Root = CollapsibleRoot;
export declare namespace Root {
	export type State = CollapsibleRootState;
	export type Props = CollapsibleRootProps;
	export type ChangeEventReason = CollapsibleRootChangeEventReason;
	export type ChangeEventDetails = CollapsibleRootChangeEventDetails;
}

/** A button that opens and closes the collapsible panel. Renders a `<button>` element. */
export const Trigger = CollapsibleTrigger;
export declare namespace Trigger {
	export type State = CollapsibleTriggerState;
	export type Props = CollapsibleTriggerProps;
}

/** A panel with the collapsible contents. Renders a `<div>` element. */
export const Panel = CollapsiblePanel;
export declare namespace Panel {
	export type State = CollapsiblePanelState;
	export type Props = CollapsiblePanelProps;
}
