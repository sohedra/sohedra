import { joinThreads as join } from "../../src/testing/lynx/threads.ts";
import type { Threads, ThreadsSetup } from "../../src/testing/lynx/threads.ts";

export * from "../../src/testing/lynx/threads.ts";

/** Every page a test joined: `endThreads` destroys them, so a failed test leaves no page running. */
const joined: Threads[] = [];

export function joinThreads(setup: ThreadsSetup): Threads {
	const threads = join(setup);
	joined.push(threads);
	return threads;
}

export function endThreads(): void {
	for (const threads of joined.splice(0)) {
		threads.destroy();
	}
}
