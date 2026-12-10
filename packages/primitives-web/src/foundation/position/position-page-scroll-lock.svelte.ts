import { acquireScrollLock } from "./position-scroll-lock.js";

/** What `usePageScrollLock` reads, from its options function. */
export interface PageScrollLockOptions {
	/** Whether the page scroll is locked now. */
	readonly enabled: boolean;
	/** The element whose document is locked (the popup's). */
	readonly element: Element | null;
}

/**
 * Locks the page scroll while a popup that isn't anchored asks for it (an open modal dialog).
 * Call once while the Root initialises.
 */
export function usePageScrollLock(options: () => PageScrollLockOptions): void {
	// Compared by value: the lock is taken again only when one of these changes.
	const enabled = $derived(options().enabled);
	const element = $derived(options().element);

	// Holds the page's scroll lock while the popup asks for it.
	$effect(() => {
		if (!enabled) {
			return;
		}
		return acquireScrollLock(element);
	});
}
