import { UidRuns } from "../../shared/elements/uids.ts";
import type { UidsMessage } from "../../shared/messages/messages.ts";

/** The background may have this many runs of elements that are gone, or as many as of those here. */
const MIN_ROOM = 256;

/** The ids of a tree's elements by Lynx's `uid`: for the answer to a query, and for the background. */
export class ElementIds {
	private readonly tellBackground: (message: UidsMessage) => void;
	private readonly ids = new Map<number, number>();
	/** The elements the background hasn't heard of. */
	private untold = new UidRuns();
	/** How many more runs the background may get before it gets all of them anew, as it does first. */
	private room = 0;

	constructor(tellBackground: (message: UidsMessage) => void) {
		this.tellBackground = tellBackground;
	}

	add(uid: number, id: number): void {
		this.ids.set(uid, id);
		this.untold.add(id, uid);
	}

	idOf(uid: number): number | undefined {
		return this.ids.get(uid);
	}

	delete(uid: number): void {
		this.ids.delete(uid);
	}

	clear(): void {
		this.ids.clear();
	}

	/** Tells the background of the new elements. Before they show, so that no event comes first. */
	tell(): void {
		const { untold } = this;
		if (untold.count === 0) return;
		this.untold = new UidRuns();
		if (untold.count <= this.room) {
			this.room -= untold.count;
			this.tellBackground({ t: "uids", runs: untold.numbers });
			return;
		}
		// So the background needn't know when Lynx's elements go: those of list rows come and go.
		const all = new UidRuns();
		for (const [uid, id] of this.ids) {
			all.add(id, uid);
		}
		this.room = Math.max(MIN_ROOM, all.count);
		this.tellBackground({ t: "uids", runs: all.numbers, all: true });
	}
}
