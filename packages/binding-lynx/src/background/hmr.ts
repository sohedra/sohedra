import { HMR } from "../shared/messages/hmr.ts";
import type { HmrToBackground, HmrToMainThread } from "../shared/messages/hmr.ts";
import type { BackgroundLynx } from "./lynx/lynx.ts";

declare const lynx: BackgroundLynx;

/** Lynx's `fetch`, a parameter of each module's factory. */
declare const fetch: (url: string) => Promise<{
	readonly ok: boolean;
	readonly status: number;
	text(): Promise<string>;
}>;

declare const __webpack_require__: { lynxHMR?: HmrCoordinator };

/** What Lynx's dev client has a framework do (`webpack-dev-transport/client/startHotDevServer.ts`). */
interface HmrCoordinator {
	/** Runs before the background updates, which waits for it; the page reloads when it rejects. */
	prepare(): Promise<void>;
	/** Runs once the background is updated. */
	finish(): void;
	/** Runs before the page reloads. */
	stop(): void;
}

/** Ends the main thread's update the dev client waits for. */
let settle: ((error?: string) => void) | undefined;

const mainThread = lynx.getCoreContext();

function send(message: HmrToMainThread): void {
	mainThread.dispatchEvent({ type: HMR, data: message });
}

// The main thread can't load a file's text.
async function load(url: string): Promise<void> {
	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`${url}: ${response.status}`);
		send({ t: "loaded", url, text: await response.text() });
	} catch (error) {
		send({ t: "failed", url, error: String(error) });
	}
}

mainThread.addEventListener(HMR, ({ data }) => {
	// Boundary: only the main thread's `hmr.ts` sends this event.
	const message = data as HmrToBackground;
	if (message.t === "load") {
		void load(message.url);
	} else {
		settle?.(message.error);
	}
});

__webpack_require__.lynxHMR = {
	prepare: () => {
		return new Promise((resolve, reject) => {
			settle = (error) => {
				if (error === undefined) {
					resolve();
				} else {
					reject(new Error(error));
				}
			};
			send({ t: "update" });
		});
	},
	finish: () => {},
	stop: () => {},
};
