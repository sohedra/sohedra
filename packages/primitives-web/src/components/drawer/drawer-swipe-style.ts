// A swipe drag written onto the popup element, every move.
import type { SwipeTrack } from "@sohedra/primitives-core/foundation/gesture";

/**
 * Writes a drag onto the element: while swiping, its transition off and its transform frozen at
 * the drag position (the inline values it replaced kept to restore); always the movement
 * variables.
 */
export class SwipeStyleWriter {
	#snapshot: [transition: string, transform: string] | null = null;

	write(
		element: HTMLElement | null,
		track: Pick<SwipeTrack, "offset" | "initial"> | null,
		swiping: boolean,
		vars: { readonly x: string; readonly y: string },
	): void {
		if (!element) {
			if (!swiping) {
				this.#snapshot = null;
			}
			return;
		}
		const style = element.style;
		if (swiping) {
			this.#snapshot ??= [style.transition, style.transform];
			style.transition = "none";
		} else if (this.#snapshot) {
			[style.transition, style.transform] = this.#snapshot;
			this.#snapshot = null;
		}
		const offset = track?.offset ?? { x: 0, y: 0 };
		const initial = track?.initial ?? { x: 0, y: 0, scale: 1 };
		if (swiping) {
			style.transform = `translate3d(${offset.x}px,${offset.y}px,0) scale(${initial.scale})`;
		}
		style.setProperty(vars.x, `${offset.x - initial.x}px`);
		style.setProperty(vars.y, `${offset.y - initial.y}px`);
	}

	/** Forgets the replaced inline values (a drag that never wrote any). */
	clear(): void {
		this.#snapshot = null;
	}
}
