/**
 * The data the native app gives the page. An app types the keys it reads by declaring them:
 *
 * ```ts
 * declare module "@sohedra/svelte-lynx" {
 * 	interface InitData {
 * 		title: string;
 * 	}
 * }
 * ```
 */
export interface InitData {
	readonly [key: string]: unknown;
}

/** What the native app gives every page, such as a theme. An app types its keys as `InitData`'s. */
export interface GlobalProps {
	readonly [key: string]: unknown;
}

/** What the host sends, before an app says which keys it has. */
export type HostData = Readonly<Record<string, unknown>>;

/** A value of the page: what reads `current` runs again when it changes. */
export interface PageValue<Value> {
	readonly current: Value;
}

/** The on-screen keyboard. */
export interface KeyboardState {
	readonly open: boolean;
	/** How much of the page it covers, in `px`; 0 when it is closed. */
	readonly height: number;
}

export const CLOSED = { open: false, height: 0 } as const;
