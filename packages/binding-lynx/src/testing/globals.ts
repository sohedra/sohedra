import type { SystemInfo } from "../shared/lynx/lynx.ts";

// What Lynx gives an app as globals. The setup file loads this before the binding, which reads them
// as it loads.

const PHONE: SystemInfo = {
	platform: "Android",
	osVersion: "15",
	engineVersion: "4.3",
	runtimeType: "quickjs",
	pixelWidth: 1170,
	pixelHeight: 2532,
	pixelRatio: 3,
	theme: {},
};

/** The real clock: a test may have put a fake one in the place of its globals. */
const { setTimeout } = globalThis;
const clock = performance.now.bind(performance);

export function realTime(): number {
	return clock();
}

export async function realWait(milliseconds: number): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** One object for both threads: a test's own values go in it until the test ends. */
const systemInfo: SystemInfo = { ...PHONE };

export function setSystemInfo(own: Partial<SystemInfo> = {}): void {
	Object.assign(systemInfo, PHONE, own);
}

/** What the app asked to run in its next frame, by the number it can cancel it with. */
const frames = new Map<number, (time: number) => void>();
let asked = 0;

/** Runs the app's callbacks for this frame; whether there were any. */
export function runAppFrame(): boolean {
	const callbacks = [...frames.values()];
	frames.clear();
	for (const callback of callbacks) {
		callback(performance.now());
	}
	return callbacks.length > 0;
}

export function dropAppFrames(): void {
	frames.clear();
}

Object.assign(globalThis, {
	SystemInfo: systemInfo,
	lynx: { SystemInfo: systemInfo },
	requestAnimationFrame(callback: (time: number) => void): number {
		asked++;
		frames.set(asked, callback);
		return asked;
	},
	cancelAnimationFrame: (id: number): boolean => frames.delete(id),
});
