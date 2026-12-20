/**
 * The data the native app gives the page. An app types the keys it reads by declaring them:
 *
 * ```ts
 * declare module "@sohedra/lynx" {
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

/** A value of the page: what reads `current` runs again when it changes. */
export interface PageValue<Value> {
	readonly current: Value;
}

/** What the native app and Lynx tell the background's page, kept over its reloads. */
export class HostValues {
	initData: InitData = $state.raw({});
	globalProps: GlobalProps = $state.raw({});
	/** Lynx tells the size after the first layout, and the font scale after the first render. */
	innerWidth: number | undefined = $state.raw();
	innerHeight: number | undefined = $state.raw();
	fontScale: number | undefined = $state.raw();

	constructor(initData: InitData | undefined, globalProps: GlobalProps | undefined) {
		this.initData = { ...initData };
		this.globalProps = { ...globalProps };
	}

	/** The host sends only the keys that change. */
	addData(data: InitData): void {
		this.initData = { ...this.initData, ...data };
	}

	resize(width: number, height: number): void {
		this.innerWidth = width;
		this.innerHeight = height;
	}
}
