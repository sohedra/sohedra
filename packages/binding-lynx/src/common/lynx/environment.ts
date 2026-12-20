/**
 * What both threads' code can reach besides ECMAScript, which no project here types with Node or
 * the DOM. The main thread has them as globals; the background gets them as parameters of each
 * module's factory (`js_libraries/lynx-core/src/common/amd.ts`). An argument only a second
 * overload takes fails when it is `undefined` rather than left out.
 */
declare global {
	/** Calls `callback` once after `delay` milliseconds; returns the timer's id. */
	function setTimeout(callback: () => void): number;
	function setTimeout(callback: () => void, delay: number): number;
	/** Cancels the timer `timeoutID`. */
	function clearTimeout(timeoutID: number): void;
	/** Calls `callback` every `delay` milliseconds; returns the timer's id. */
	function setInterval(callback: () => void, delay: number): number;
	/** Cancels the timer `intervalID`. */
	function clearInterval(intervalID: number): void;
	/** Calls `callback` before the next frame; returns the request's id. */
	function requestAnimationFrame(callback: (timeStamp?: number) => void): number;
	/** Cancels the request `requestID`. */
	function cancelAnimationFrame(requestID: number): void;
	/** Writes to Lynx's log. */
	const console: LynxConsole;
}

/** Lynx's console: each method writes `data` at its level. */
export interface LynxConsole {
	/** Writes at the log level. */
	log(...data: unknown[]): void;
	/** Writes at the info level. */
	info(...data: unknown[]): void;
	/** Writes at the warning level. */
	warn(...data: unknown[]): void;
	/** Writes at the error level. */
	error(...data: unknown[]): void;
	/** Writes at the debug level. */
	debug(...data: unknown[]): void;
}
