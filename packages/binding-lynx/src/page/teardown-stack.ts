/** What a mount made and must take down when it ends, taken down last first. */
export class TeardownStack {
	private readonly teardowns: (() => void)[] = [];
	private disposed = false;

	/** Runs `teardown` when the stack is disposed, or at once if it already is. */
	defer(teardown: () => void): void {
		if (this.disposed) {
			teardown();
			return;
		}
		this.teardowns.push(teardown);
	}

	/** Runs every teardown, last first. One that throws goes to `report`, and the rest still run. */
	dispose(report: (error: unknown) => void): void {
		if (this.disposed) return;
		this.disposed = true;
		for (const teardown of this.teardowns.reverse()) {
			try {
				teardown();
			} catch (error) {
				report(error);
			}
		}
	}
}
