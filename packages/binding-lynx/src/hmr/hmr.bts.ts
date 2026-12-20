import { HOT_UPDATE } from "../common/protocol/hot-update.ts";
import type {
	HotUpdateToBackground,
	HotUpdateToMainThread,
} from "../common/protocol/hot-update.ts";

/** Lynx's `fetch`, a parameter of each module's factory. */
declare const fetch: (url: string) => Promise<{
	readonly ok: boolean;
	readonly status: number;
	text(): Promise<string>;
}>;

declare const __webpack_require__: { lynxHMR?: HotUpdateCoordinator };

/** What Lynx's dev client has a framework do (`webpack-dev-transport/client/startHotDevServer.ts`). */
interface HotUpdateCoordinator {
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

function send(message: HotUpdateToMainThread): void {
	mainThread.dispatchEvent({ type: HOT_UPDATE, data: message });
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

mainThread.addEventListener(HOT_UPDATE, ({ data }) => {
	// Boundary: only the main thread's `hmr.mts.ts` sends this event.
	const message = data as HotUpdateToBackground;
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
