// A TooltipStore as Tooltip.Root builds it, on the fake platform: for the tests of Tooltip and of
// the popup, focus and position jobs it runs.
import { flushSync } from "svelte";

import { TooltipStore, type TooltipStoreProps } from "../../src/components/tooltip/index.js";
import { bound, type PlatformTypes } from "../../src/foundation/kernel/index.js";
import { root } from "./kit-effects.svelte.js";
import { createFakePlatform, type FakePlatform } from "./kit-fake-platform.js";
import { event } from "./kit-stand-ins.js";

type Props = TooltipStoreProps<unknown, PlatformTypes> & { open: boolean | undefined };

/** Tooltip.Root's props as `$state`, the way the component exposes them, with the binding. */
export type TooltipProps = { -readonly [K in keyof Props]: Props[K] };

/** The data a trigger forwards to the tooltip it owns, as Tooltip.Trigger forwards it. */
export const TRIGGER_DATA = { payload: undefined, closeOnClick: true, closeDelay: 0 };

/**
 * A TooltipStore over `$state` props with `open` bound to them, on a fake platform, connected in an
 * effect root that the test's end destroys.
 */
export function createTooltip(
	initial: Partial<TooltipProps> = {},
	platform: FakePlatform = createFakePlatform({ events: { none: () => event("sohedra") } }),
) {
	const props = $state<TooltipProps>({
		open: undefined,
		defaultOpen: undefined,
		triggerId: undefined,
		defaultTriggerId: undefined,
		onOpenChange: undefined,
		onOpenChangeComplete: undefined,
		disabled: undefined,
		disableHoverablePopup: undefined,
		trackCursorAxis: undefined,
		...initial,
	});
	const store = new TooltipStore(() => props, {
		open: bound(
			() => props.open,
			(next) => (props.open = next),
		),
		defaultPopupId: "popup",
		tree: null,
		nested: false,
		platform,
	});
	root(() => store.connect());
	flushSync();
	return { props, store, platform, scheduler: platform.scheduler };
}
