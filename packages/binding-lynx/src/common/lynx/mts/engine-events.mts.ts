/**
 * The engine's events on the main thread (`lynx.getEngine()`). Each one's data is the engine call's
 * arguments (`core/renderer/template_assembler.h`, DispatchEventFromEngineToCoreContext).
 */
export interface EngineEvents {
	/** The engine renders the page for the first time. */
	readonly __RenderPage: readonly [
		data: Readonly<Record<string, unknown>> | null,
		options: unknown,
	];
	/** The host sends new page data, or reloads when the options hold `reloadTemplate`. */
	readonly __UpdatePage: readonly [data: unknown, options: unknown];
	/** The host sends new global props. */
	readonly __UpdateGlobalProps: readonly [data: unknown];
	/** A reload is about to take the page's components down. */
	readonly __RemoveComponents: readonly [];
}
