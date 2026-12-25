import { encodeToBackground, replyMessage } from "../../shared/messages/messages.ts";
import type { ToBackgroundMessage } from "../../shared/messages/messages.ts";
import { WaitingCalls } from "../../shared/messages/waiting-calls.ts";
import { guard, reportTo } from "../../shared/page/report.ts";
import { AfterFlushQueues } from "../after-flush.ts";
import type { PageElements } from "../elements/element-stores.ts";
import { ElementTreeMainThread } from "../elements/element-tree.ts";
import type { ElementTreeLynx } from "../elements/element-tree.ts";
import { ReceivedFunctions } from "../functions/main-thread-function.ts";
import type { EngineElement } from "../lynx/element-functions.ts";
import type { MainThreadLynx } from "../lynx/lynx.ts";

export type RunMainThreadLynx = Pick<MainThreadLynx, "getJSContext" | "reportError">;

/**
 * One run of the app on the main thread, which the background's run of the same number fills. It has
 * all that ends with it: its elements, and the calls that wait.
 */
export class RunMainThread {
	readonly number: number;
	readonly tree: ElementTreeMainThread;
	/** Whether the background said that the run failed there: nothing of it follows. */
	failed = false;
	private readonly lynx: RunMainThreadLynx;
	private readonly afterFlushQueues: AfterFlushQueues;
	/** The calls that the run's main-thread functions made to the background. */
	private readonly ofBackground = new WaitingCalls();

	constructor(
		number: number,
		lynx: RunMainThreadLynx,
		globals: ElementTreeLynx,
		root: EngineElement,
		elements: PageElements,
	) {
		this.number = number;
		this.lynx = lynx;
		const { ofBackground } = this;
		this.afterFlushQueues = new AfterFlushQueues(globals, (call, answer) => {
			this.send(replyMessage(call, answer));
		});
		this.tree = new ElementTreeMainThread(globals, root, this.afterFlushQueues, elements, {
			runNumber: number,
			report: (error) => reportTo(lynx, error),
			askForRows: (ids) => this.send({ t: "rows", ids }),
			rowsMade: (ids) => this.send({ t: "rowsMade", ids }),
			uids: (message) => this.send(message),
			functions: new ReceivedFunctions({
				calls: ofBackground,
				send: (message) => this.send(message),
			}),
			ofBackground,
		});
	}

	/** Sends `message` to the background's run. What the send throws is reported. */
	send(message: ToBackgroundMessage): void {
		guard(this.lynx, () => {
			this.lynx.getJSContext().dispatchEvent(encodeToBackground(message, this.number));
		});
	}

	/** The run's elements were flushed: what waited for that runs. */
	flushed(): void {
		this.afterFlushQueues.flushed();
	}

	/** Its calls end. Its elements stay on screen until the next run shows. */
	end(): void {
		this.ofBackground.abandon();
		this.afterFlushQueues.drop();
	}
}
