/**
 * Elements' ids by the number Lynx gives each, its `uid`, which events name an element by. Both count
 * up as elements are made, so they are kept as runs, which are few: an id, its uid, and how many
 * numbers from there both have. A run may cover the id of a text, which no event names.
 */
export class UidRuns {
	/** Three numbers for each run, as they cross the threads. */
	readonly numbers: number[] = [];

	get count(): number {
		return this.numbers.length / 3;
	}

	/** Adds an element, which was made after those added before. */
	add(id: number, uid: number): void {
		const { numbers } = this;
		const [firstId, firstUid, length] = this.run(numbers.length - 3);
		if (length > 0 && id - firstId >= length && id - firstId === uid - firstUid) {
			numbers[numbers.length - 1] = id - firstId + 1;
		} else {
			numbers.push(id, uid, 1);
		}
	}

	/** Adds the runs in `numbers`, whose elements were made after those added before. */
	addRuns(numbers: readonly number[]): void {
		for (const number of numbers) {
			this.numbers.push(number);
		}
	}

	idOf(uid: number): number | undefined {
		// From the last: what shows now was made last.
		for (let at = this.numbers.length - 3; at >= 0; at -= 3) {
			const [firstId, firstUid, length] = this.run(at);
			if (uid >= firstUid && uid < firstUid + length) return firstId + uid - firstUid;
		}
		return undefined;
	}

	/** The run at `at`; an empty one before the first. */
	private run(at: number): [firstId: number, firstUid: number, length: number] {
		const { numbers } = this;
		return [numbers[at] ?? 0, numbers[at + 1] ?? 0, numbers[at + 2] ?? 0];
	}
}
