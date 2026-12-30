import type { LynxElement } from "@sohedra/svelte-lynx";

/** How far a scroller has gone from its start, and how far it goes: at least that, on iOS. */
interface Scrolled {
	readonly scrollX: number;
	readonly scrollY: number;
	readonly scrollRange?: number;
}

/** Asks Lynx about the scrollers in `popup` that hold `target`. */
async function scrollersUnder(popup: LynxElement, target: LynxElement): Promise<Scrolled[]> {
	const scrollers = await popup.querySelectorAll("scroll-view,list");
	const under = scrollers.filter((scroller) => scroller.contains(target));
	return Promise.all(under.map((scroller) => scroller.invoke("getScrollInfo")));
}

/** The scrollers in a popup that a finger came down on, as Lynx tells of them a moment later. */
export class FingerScrollers {
	#scrollers: readonly Scrolled[] | null = null;
	/** Lynx has told of them. */
	readonly answer: Promise<void>;

	constructor(popup: LynxElement, target: LynxElement) {
		const told = (scrollers: readonly Scrolled[]) => void (this.#scrollers = scrollers);
		// One that left the page scrolls nothing.
		this.answer = scrollersUnder(popup, target).then(told, () => told([]));
	}

	get isKnown(): boolean {
		return this.#scrollers !== null;
	}

	/** Whether one of them still goes where a finger does that moves by `distance` along the axis. */
	scrolls(vertical: boolean, distance: number): boolean {
		return (this.#scrollers ?? []).some(({ scrollX, scrollY, scrollRange = 0 }) => {
			const [along, across] = vertical ? [scrollY, scrollX] : [scrollX, scrollY];
			// The range is of the axis it scrolls along, which only an offset tells.
			return distance > 0 ? along > 0 : across === 0 && along < scrollRange;
		});
	}
}

/** None, as for a mouse. */
export const NO_SCROLLERS: Pick<FingerScrollers, "answer" | "isKnown" | "scrolls"> = {
	answer: Promise.resolve(),
	isKnown: true,
	scrolls: () => false,
};
