import { TeardownStack } from "./teardown-stack.ts";

export interface PageLifetimeDeps {
	/** Starts the thread's part of `mount`. What it throws is reported. */
	startMount(mount: Mount): void;
	report(error: unknown): void;
}

/**
 * A page's lifetime on one thread, the same on both: it waits, runs one mount at a time, and ends.
 * A reload ends the mount and makes the next; the thread's page begins each mount.
 */
export class PageLifetime {
	private readonly deps: PageLifetimeDeps;
	private state: "waiting" | "running" | "ended" = "waiting";
	private mount: Mount = new Mount(0);

	constructor(deps: PageLifetimeDeps) {
		this.deps = deps;
	}

	get currentMount(): Mount {
		return this.mount;
	}

	get waiting(): boolean {
		return this.state === "waiting";
	}

	get running(): boolean {
		return this.state === "running";
	}

	get ended(): boolean {
		return this.state === "ended";
	}

	/** Begins the first mount. */
	start(): void {
		if (this.state !== "waiting") return;
		this.state = "running";
		this.guard(() => this.deps.startMount(this.mount));
	}

	/** Ends the mount and makes the next, which begins now if the page runs, or else at its start. */
	reload(): void {
		if (this.state === "ended") return;
		this.endMount(this.mount);
		const mount = new Mount(this.mount.number + 1);
		this.mount = mount;
		if (this.state === "running") {
			this.guard(() => this.deps.startMount(mount));
		}
	}

	/** The page ends: its mount ends, and none follows. */
	end(): void {
		if (this.state === "ended") return;
		this.state = "ended";
		this.endMount(this.mount);
	}

	/** Runs `step`; what it throws is reported. */
	guard(step: () => void): void {
		try {
			step();
		} catch (error) {
			this.deps.report(error);
		}
	}

	private endMount(mount: Mount): void {
		mount.teardowns.dispose((error) => this.deps.report(error));
	}
}

/** One mount of the page: from the page's start or a reload until the next reload or its end. */
export class Mount {
	readonly number: number;
	readonly teardowns: TeardownStack = new TeardownStack();

	constructor(number: number) {
		this.number = number;
	}
}
