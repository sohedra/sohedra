import { CLOSED } from "../../shared/page/host.ts";
import type { HostData, KeyboardState } from "../../shared/page/host.ts";

/** `updateCardData`'s type when the data replaces the old. */
const RESET_DATA = 1;

/** What the native app and Lynx tell the background's page, kept over its reloads. */
export class HostValues {
	initData: HostData = $state.raw({});
	globalProps: HostData = $state.raw({});
	/** Lynx tells the size after the first layout, and the font scale after the first render. */
	innerWidth: number | undefined = $state.raw();
	innerHeight: number | undefined = $state.raw();
	fontScale: number | undefined = $state.raw();

	constructor(initData: HostData | undefined, globalProps: HostData | undefined) {
		this.initData = { ...initData };
		this.globalProps = { ...globalProps };
	}

	/** The host sends only the keys that change. */
	addData(data: HostData): void {
		this.initData = { ...this.initData, ...data };
	}

	/** The host sent page data: Lynx's `type` says whether it replaces the old data or adds to it. */
	updateData(data: HostData, type: number): void {
		if (type === RESET_DATA) {
			this.initData = data;
		} else {
			this.addData(data);
		}
	}

	resize(width: number, height: number): void {
		this.innerWidth = width;
		this.innerHeight = height;
	}
}

/**
 * The keyboard as the host tells of it, from the first read: Android watches it only for a listener.
 * One that is open by then is known once it changes.
 */
export class Keyboard {
	private readonly listen: (heard: (status: string, height: number) => void) => void;
	private state: KeyboardState = $state.raw(CLOSED);
	private listens = false;

	constructor(listen: (heard: (status: string, height: number) => void) => void) {
		this.listen = listen;
	}

	get current(): KeyboardState {
		if (!this.listens) {
			this.listens = true;
			this.listen((status, height) => this.changed(status, height));
		}
		return this.state;
	}

	private changed(status: string, sent: number): void {
		const open = status === "on";
		// Android measures to the bottom of the view: a closed keyboard may have a height, and an open
		// one below the view has one under zero.
		// @workaround keyboard-height kind=lynx-bug delete-when="Android gives a closed keyboard the height 0, and an open one its own"
		const height = open ? Math.max(sent, 0) : 0;
		if (open !== this.state.open || height !== this.state.height) {
			this.state = { open, height };
		}
	}
}
