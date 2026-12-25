import type { NativeMethod } from "./page.ts";
import { currentPage } from "./page.ts";

/** The native app around the page. */
export const hostApp = {
	/** Gives the page new data; the keys it leaves out stay. */
	async setInitData(data: Record<string, unknown>): Promise<void> {
		const page = currentPage();
		page.updateInitData(data);
		await page.settled();
	},

	/** Gives the page new global props; those it leaves out stay. */
	async setGlobalProps(globalProps: Record<string, unknown>): Promise<void> {
		const page = currentPage();
		page.updateGlobalProps(globalProps);
		await page.settled();
	},

	/** Sends the page an event, which `on(host, name, …)` hears with `args`. */
	async sendEvent(name: string, ...args: readonly unknown[]): Promise<void> {
		const page = currentPage();
		page.sendFromHost(name, args);
		await page.settled();
	},

	/**
	 * Answers a native method, which the app calls with `element.invoke(method, params)`. One that
	 * throws makes the call fail.
	 */
	answer(method: string, answer: NativeMethod): void {
		currentPage().answer(method, answer);
	},

	/** Reloads the page, with new data. */
	async reload(initData: Record<string, unknown> = {}): Promise<void> {
		const page = currentPage();
		page.reload(initData);
		await page.settled();
	},
};
