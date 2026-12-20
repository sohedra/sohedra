import { HOT_UPDATE } from "../common/protocol/hot-update.ts";
import type {
	HotUpdateToBackground,
	HotUpdateToMainThread,
} from "../common/protocol/hot-update.ts";

type Loaded = (error: Error | null, update?: unknown) => void;

declare const __webpack_require__: {
	/** Loads an update's list of scripts, then each script (`chunk-loading-webpack-plugin`). */
	lynxHMRLoad?: (url: string, done: Loaded) => void;
};

declare global {
	interface ImportMeta {
		readonly webpackHot: {
			/** Applies the next update; `null` when the dev server has none. */
			check(autoApply: true): Promise<readonly unknown[] | null>;
		};
	}
}

const loading = new Map<string, Loaded>();

const background = lynx.getJSContext();

function send(message: HotUpdateToBackground): void {
	background.dispatchEvent({ type: HOT_UPDATE, data: message });
}

async function update(): Promise<void> {
	try {
		const updated = await import.meta.webpackHot.check(true);
		if (updated === null) throw new Error("The dev server has no update for the main thread.");
		send({ t: "updated" });
	} catch (error) {
		send({ t: "updated", error: String(error) });
	}
}

/** What the file at `url` exports. */
function read(url: string, text: string): unknown {
	if (url.endsWith(".json")) return JSON.parse(text);
	const exports = {};
	// Lynx runs a script it loads as text the same way (`QuickContext::EvalBuf`).
	// oxlint-disable-next-line no-new-func, typescript/no-implied-eval, typescript/no-unsafe-call
	new Function("exports", text)(exports);
	return exports;
}

background.addEventListener(HOT_UPDATE, ({ data }) => {
	// Boundary: only the background's `hmr.bts.ts` sends this event.
	const message = data as HotUpdateToMainThread;
	if (message.t === "update") {
		void update();
		return;
	}
	const done = loading.get(message.url);
	loading.delete(message.url);
	if (message.t === "failed") {
		done?.(new Error(message.error));
		return;
	}
	try {
		done?.(null, read(message.url, message.text));
	} catch (error) {
		// Boundary: the parser and the update's script throw errors.
		done?.(error as Error);
	}
});

__webpack_require__.lynxHMRLoad = (url, done) => {
	loading.set(url, done);
	send({ t: "load", url });
};
