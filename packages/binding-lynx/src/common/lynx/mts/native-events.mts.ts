/** The native side's events on the main thread (`lynx.getNative()`). */
export interface NativeEvents {
	/** The view is destroyed (`core/shell/lynx_shell.cc`). The data is the instance id. */
	readonly __DestroyLifetime: unknown;
}
