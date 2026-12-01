import type {
	TabsRootChangeEventDetails as PlatformTabsRootChangeEventDetails,
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
} from "@sohedra/primitives-core/tabs";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type { SohedraComponentProps, WebTypes } from "../../foundation/kernel/index.js";

export type {
	TabsIndicatorState,
	TabsListState,
	TabsPanelState,
	TabsRootChangeEventReason,
	TabsRootOrientation,
	TabsRootState,
	TabsTabActivationDirection,
	TabsTabMetadata,
	TabsTabPosition,
	TabsTabSize,
	TabsTabState,
	TabsTabValue,
};

/** The details of a value change: why and how it happened, and `cancel()` to refuse it. */
export type TabsRootChangeEventDetails = PlatformTabsRootChangeEventDetails<WebTypes>;

/** The props of Tabs.Root. */
export interface TabsRootProps extends Omit<
	SohedraComponentProps<HTMLAttributes<HTMLDivElement>, TabsRootState, HTMLDivElement>,
	"onchange"
> {
	/**
	 * The value of the currently active `Tab` (`bind:value`). Use when the component is controlled.
	 * When the value is `null`, no Tab will be active.
	 *
	 * An object value held in your own `$state` should be `$state.raw` (or use a primitive key):
	 * `$state` proxies an object, and the proxy is not `===` to the object a tab compares with.
	 */
	value?: TabsTabValue;
	/**
	 * The default value. Use when the component is not controlled.
	 * When the value is `null`, no Tab will be active.
	 * @default 0
	 */
	defaultValue?: TabsTabValue;
	/**
	 * The component orientation (layout flow direction).
	 * @default 'horizontal'
	 */
	orientation?: TabsRootOrientation | undefined;
	/**
	 * Callback invoked when new value is being set.
	 *
	 * The event `reason` is `'none'` for user-initiated changes, such as a click or keyboard
	 * navigation; `'initial'` for the first automatic selection or fallback in uncontrolled roots
	 * when `defaultValue` is omitted or `undefined`, including when the implicit initial value is
	 * disabled or missing; `'disabled'` for automatic fallback when the selected tab becomes
	 * disabled in uncontrolled roots; or `'missing'` for automatic fallback when the selected tab is
	 * removed, or when an explicit `defaultValue` never matches a mounted tab in uncontrolled roots.
	 *
	 * For automatic changes, the selected value can be `null` when no enabled Tab is available as a
	 * fallback.
	 *
	 * Automatic changes cannot be canceled; calling `eventDetails.cancel()` for `'initial'`,
	 * `'disabled'`, or `'missing'` has no effect.
	 */
	onValueChange?:
		| ((value: TabsTabValue, eventDetails: TabsRootChangeEventDetails) => void)
		| undefined;
}

/** The props of Tabs.List. */
export interface TabsListProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TabsListState,
	HTMLDivElement
> {
	/**
	 * Whether to automatically change the active tab on arrow key focus.
	 * Otherwise, tabs will be activated using <kbd>Enter</kbd> or <kbd>Space</kbd> key press.
	 * @default false
	 */
	activateOnFocus?: boolean | undefined;
	/**
	 * Whether to loop keyboard focus back to the first item
	 * when the end of the list is reached while using the arrow keys.
	 * @default true
	 */
	loopFocus?: boolean | undefined;
}

/** The props of Tabs.Tab. */
export interface TabsTabProps extends Omit<
	SohedraComponentProps<HTMLButtonAttributes, TabsTabState>,
	"value"
> {
	/** The value of the Tab. */
	value: TabsTabValue;
	/**
	 * Whether the Tab is disabled.
	 *
	 * If a first Tab on a `<Tabs.List>` is disabled, it won't initially be selected.
	 * Instead, the next enabled Tab will be selected.
	 * However, it does not work like this during server-side rendering, as it is not known
	 * during pre-rendering which Tabs are disabled.
	 * To work around it, ensure that `defaultValue` or `value` on `<Tabs.Root>` is set to an enabled
	 * Tab's value.
	 */
	disabled?: boolean | undefined;
	/**
	 * Whether the component renders a native `<button>` element when replacing it via the
	 * `render` snippet. Set to `false` if the rendered element is not a button (e.g. `<div>`).
	 * @default true
	 */
	nativeButton?: boolean | undefined;
}

/** The props of Tabs.Panel. */
export interface TabsPanelProps extends SohedraComponentProps<
	HTMLAttributes<HTMLDivElement>,
	TabsPanelState,
	HTMLDivElement
> {
	/**
	 * The value of the TabPanel. It will be shown when the Tab with the corresponding value is
	 * active.
	 */
	value: TabsTabValue;
	/**
	 * Whether to keep the HTML element in the DOM while the panel is hidden.
	 * @default false
	 */
	keepMounted?: boolean | undefined;
}

/** The props of Tabs.Indicator. */
export interface TabsIndicatorProps extends SohedraComponentProps<
	HTMLAttributes<HTMLSpanElement>,
	TabsIndicatorState,
	HTMLSpanElement
> {
	/**
	 * Whether to render itself before hydration.
	 * This minimizes the time that the indicator isn't visible after server-side rendering.
	 * @default false
	 */
	renderBeforeHydration?: boolean | undefined;
}
