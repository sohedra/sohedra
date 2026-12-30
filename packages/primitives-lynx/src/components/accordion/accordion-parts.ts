import AccordionHeader from "./accordion-header.svelte";
import AccordionItem from "./accordion-item.svelte";
import AccordionPanel from "./accordion-panel.svelte";
import AccordionRootSvelte from "./accordion-root.svelte";
import AccordionTrigger from "./accordion-trigger.svelte";
import type {
	AccordionHeaderProps,
	AccordionHeaderState,
	AccordionItemChangeEventDetails,
	AccordionItemChangeEventReason,
	AccordionItemProps,
	AccordionItemState,
	AccordionPanelProps,
	AccordionPanelState,
	AccordionRootChangeEventDetails,
	AccordionRootChangeEventReason,
	AccordionRootComponent,
	AccordionRootProps,
	AccordionRootState,
	AccordionTriggerProps,
	AccordionTriggerState,
	AccordionValue,
} from "./accordion-types.js";

/** Groups all parts of the accordion. Renders a `<view>` element. */
export const Root: AccordionRootComponent = AccordionRootSvelte;
export declare namespace Root {
	export type Value<TValue = unknown> = AccordionValue<TValue>;
	export type State<TValue = unknown> = AccordionRootState<TValue>;
	export type Props<TValue = unknown> = AccordionRootProps<TValue>;
	export type ChangeEventReason = AccordionRootChangeEventReason;
	export type ChangeEventDetails = AccordionRootChangeEventDetails;
}

/** Groups an accordion header with the corresponding panel. Renders a `<view>` element. */
export const Item = AccordionItem;
export declare namespace Item {
	export type State = AccordionItemState;
	export type Props = AccordionItemProps;
	export type ChangeEventReason = AccordionItemChangeEventReason;
	export type ChangeEventDetails = AccordionItemChangeEventDetails;
}

/** A heading that labels the corresponding panel. Renders a `<view>` element. */
export const Header = AccordionHeader;
export declare namespace Header {
	export type State = AccordionHeaderState;
	export type Props = AccordionHeaderProps;
}

/** A button that opens and closes the corresponding panel. Renders a `<view>` element. */
export const Trigger = AccordionTrigger;
export declare namespace Trigger {
	export type State = AccordionTriggerState;
	export type Props = AccordionTriggerProps;
}

/** A collapsible panel with the accordion item contents. Renders a `<view>` element. */
export const Panel = AccordionPanel;
export declare namespace Panel {
	export type State = AccordionPanelState;
	export type Props = AccordionPanelProps;
}
