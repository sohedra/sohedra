import type { ComponentProps } from "svelte";
import { onTestFinished, vi } from "vitest";

import ToastApp from "../components/toast/fixtures/toast-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

export type ToastAppProps = ComponentProps<typeof ToastApp>;

/** The app with toasts that stay until they are closed, unless `props` say otherwise, on a clock only a test moves. */
export async function drawToasts(props: ToastAppProps = {}) {
	const screen = await drawScreen(ToastApp, props, { width: 60, height: 24 });
	vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
	onTestFinished(() => void vi.useRealTimers());
	const { app, act, setup, linesOf, boxOf, mouse } = screen;
	const { manager } = app;
	return {
		...screen,
		manager,
		// The mouse's own click waits for the clock.
		click: async (id: string, dx = 0) => {
			const [x, y] = boxOf(id);
			await act(() => mouse.pressDown(x + dx, y));
			await act(() => mouse.release(x + dx, y));
		},
		add: async (options: Parameters<typeof manager.add>[0]) => {
			let id = "";
			await act(() => void (id = manager.add(options)));
			return id;
		},
		/** The titles that show, from the top. */
		shown: () =>
			app
				.own()
				.toasts.map(({ id }) => linesOf(`${id} title`)?.[0])
				.filter((title) => title !== undefined),
		isExpanded: () => linesOf("state") !== null,
		/** Time goes by. */
		wait: (ms: number) => act(() => vi.advanceTimersByTime(ms)),
		f6: () => act(() => setup.mockInput.pressKey("F6")),
	};
}
