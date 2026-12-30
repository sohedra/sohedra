import type { ComponentProps } from "svelte";
import { onTestFinished, vi } from "vitest";

import DrawerApp from "../components/drawer/fixtures/drawer-app.svelte";
import { drawScreen } from "./kit-screen.svelte.js";

export type DrawerAppProps = ComponentProps<typeof DrawerApp>;

/** So long that a drag is no fling, which its whole time tells. */
const REST_MS = 1000;
/** How long the mouse takes from cell to cell. */
const STEP_MS = 10;

/** The app's drawer on a screen of 60 by 24, closed unless `props` say otherwise. */
export async function drawDrawer(props: DrawerAppProps = {}) {
	const drawer = await drawScreen(DrawerApp, props, { width: 60, height: 24 });
	return { ...drawer, ...dragging(drawer), isOpen: () => drawer.linesOf("popup") !== null };
}

/** A drag with the mouse in a drawn app, step by step, on a clock that only it moves. */
export function dragging({
	act,
	boxOf,
	mouse,
}: Pick<Awaited<ReturnType<typeof drawScreen>>, "act" | "boxOf" | "mouse">) {
	if (!vi.isFakeTimers()) {
		vi.useFakeTimers({ toFake: ["performance"] });
		onTestFinished(() => void vi.useRealTimers());
	}
	let at: readonly [number, number] = [0, 0];
	const rest = () => act(() => vi.advanceTimersByTime(REST_MS));
	const pull = async (dx: number, dy: number) => {
		const from = at;
		at = [from[0] + dx, from[1] + dy];
		await act(async () => {
			const steps = Math.max(Math.abs(dx), Math.abs(dy));
			for (let i = 1; i <= steps; i++) {
				const [x, y] = [dx, dy].map((way) => Math.round((way * i) / steps)) as [number, number];
				vi.advanceTimersByTime(STEP_MS);
				await mouse.moveTo(from[0] + x, from[1] + y);
			}
		});
	};
	const letGo = () => act(() => mouse.release(...at));
	const grab = async (id: string, dx = 1, dy = 0) => {
		const [x, y] = boxOf(id);
		at = [x + dx, y + dy];
		await act(() => mouse.pressDown(...at));
	};
	return {
		/** The main button goes down in `id`'s box, `dx` and `dy` cells into it. */
		grab,
		/** The held mouse goes on, cell by cell. */
		pull,
		letGo,
		/** The held mouse rests, so that letting go is no fling. */
		rest,
		/** Drags `id` and lets go after a rest. */
		drag: async (id: string, dx: number, dy: number) => {
			await grab(id);
			await pull(dx, dy);
			await rest();
			await letGo();
		},
	};
}
