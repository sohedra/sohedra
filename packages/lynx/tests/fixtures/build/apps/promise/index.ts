// A page whose background reports, through the test's `record`, what its code sees of `Promise` and
// of the microtask queue, then throws in a queued callback and leaves a rejection unhandled.
import { mountPage } from "@sohedra/lynx";
import { background } from "@sohedra/lynx/environment";
import { promiseFacts as libraryFacts } from "promise-lib";

import Page from "./Page.svelte";
import { microtaskOrder, promiseFacts } from "./probes.ts";

declare const record: (name: string, value: unknown) => void;

mountPage(Page, { onError: (error) => record("heard", error.message) });

if (background) {
	record("app", promiseFacts());
	record("library", libraryFacts());
	microtaskOrder((order: string[]) => {
		record("order", order);
		queueMicrotask(() => {
			throw new Error("A queued callback threw.");
		});
		void Promise.reject(new Error("Nobody handled this rejection."));
	});
}
