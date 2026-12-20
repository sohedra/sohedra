import type { SystemInfo } from "../system-info.ts";
import type { BackgroundLynx, NativeModules } from "./lynx.bts.ts";

/**
 * What the background's code can reach besides `environment.ts`. `lynx` and `NativeModules` are
 * parameters of each module's factory, not globals (`js_libraries/lynx-core/src/common/amd.ts`);
 * `SystemInfo` is a global. The factory shadows `window`, `document`, `self`, `navigator` and
 * `global` with `undefined`.
 */
declare global {
	/** `lynx` on the background. */
	const lynx: BackgroundLynx;
	/** The host app's native modules. */
	const NativeModules: NativeModules;
	/** The device and engine. */
	var SystemInfo: SystemInfo;
}
