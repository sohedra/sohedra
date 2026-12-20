/** The on-screen keyboard. */
export interface KeyboardState {
	readonly open: boolean;
	/** How much of the page it covers, in `px`; 0 when it is closed. */
	readonly height: number;
}

export const CLOSED = { open: false, height: 0 } as const;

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
		const height = open ? Math.max(sent, 0) : 0;
		if (open !== this.state.open || height !== this.state.height) {
			this.state = { open, height };
		}
	}
}
