// The system's close requests on the web: Android's back gesture reaches the topmost open drawer
// through a `CloseWatcher`.
import type { DrawerStore } from "@sohedra/primitives-core/drawer";
import { REASONS } from "@sohedra/primitives-core/foundation/kernel";

import {
	createChangeEventDetails,
	ownerWindow,
	userAgent,
	type WebTypes,
} from "../../foundation/kernel/index.js";

interface CloseWatcherLike {
	addEventListener(type: "cancel", listener: (event: Event) => void): void;
	removeEventListener(type: "cancel", listener: (event: Event) => void): void;
	destroy(): void;
}

/**
 * On Android, while the drawer hears the system's close requests, listens to a `CloseWatcher`, so
 * the back gesture closes it. Call once while the Root initialises.
 */
export function useDrawerCloseWatcher(drawer: DrawerStore<WebTypes>): void {
	// A `CloseWatcher` while the drawer hears close requests, on Android.
	$effect(() => {
		if (!drawer.hearsCloseRequests || !userAgent.os.android) {
			return;
		}
		// Boundary: `CloseWatcher` isn't in TypeScript's DOM library yet.
		const win = ownerWindow(drawer.dialog.popup.popupElement) as Window & {
			CloseWatcher?: new () => CloseWatcherLike;
		};
		const CloseWatcherCtor = win.CloseWatcher;
		if (!CloseWatcherCtor) {
			return;
		}
		const onCancel = (event: Event) => {
			const details = createChangeEventDetails(REASONS.closeWatcher, event);
			// A canceled close keeps the watcher for the next request.
			if (drawer.requestClose(details, event.cancelable)) {
				event.preventDefault();
			}
		};
		// The browser destroys the watcher before `close`: the request is handled from `cancel`.
		const watcher = new CloseWatcherCtor();
		// Native: a CloseWatcher is no element, so Svelte's event handling has no part in it.
		watcher.addEventListener("cancel", onCancel);
		return () => {
			watcher.removeEventListener("cancel", onCancel);
			watcher.destroy();
		};
	});
}
