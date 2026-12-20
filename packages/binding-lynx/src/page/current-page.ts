export interface CurrentPageStartDeps<Page> {
	/** Makes the page; called only when none runs. */
	makePage(): Page;
	/** Reports a start refused because a page already runs. */
	report(error: unknown): void;
}

/** The page a thread's entry points forward to: one at a time in a view. */
export class CurrentPage<Page> {
	private page: Page | undefined;
	/** The steps that came before the page, once `keepEarly` asked for them. */
	private early: ((page: Page) => void)[] | undefined;

	/** Keeps the steps forwarded from now until the page starts, for `forwardEarly`. */
	keepEarly(): void {
		this.early = [];
	}

	/** Makes the page and holds it, or reports a second start and makes none. */
	start<Started extends Page>(deps: CurrentPageStartDeps<Started>): Started | undefined {
		if (this.page !== undefined) {
			deps.report(new Error("A page is already mounted in this view."));
			return undefined;
		}

		const page = deps.makePage();
		this.page = page;

		return page;
	}

	/** Whether a forwarded step runs, now or once the page starts. */
	get takesSteps(): boolean {
		return this.page !== undefined || this.early !== undefined;
	}

	/** What `read` gives of the page, when one runs. */
	read<Value>(read: (page: Page) => Value): Value | undefined {
		return this.page === undefined ? undefined : read(this.page);
	}

	/** Calls `step` with the page, when one runs. */
	forward(step: (page: Page) => void): void {
		if (this.page === undefined) {
			this.early?.push(step);
		} else {
			step(this.page);
		}
	}

	/** Calls the steps that came before the page with it, in order. */
	forwardEarly(): void {
		const early = this.early ?? [];
		this.early = undefined;
		for (const step of early) {
			this.forward(step);
		}
	}

	/** Lets go of the page, then ends it with `step`: a new page may start even if `step` throws. */
	end(step: (page: Page) => void): void {
		const page = this.page;
		if (page === undefined) return;
		this.page = undefined;
		step(page);
	}
}
