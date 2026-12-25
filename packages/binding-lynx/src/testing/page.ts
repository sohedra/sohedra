import { flushSync } from "svelte";
import type { Component } from "svelte";

import type { SystemInfo } from "../shared/lynx/lynx.ts";
import type { PageProps } from "../shared/page/mount-page.ts";
import { mainThreadCopy } from "./copies.ts";
import { dropAppFrames, realWait, runAppFrame, setSystemInfo } from "./globals.ts";
import { TestEngine } from "./lynx/engine.ts";
import type { SentEvent, TestElement } from "./lynx/engine.ts";
import type { TestList } from "./lynx/list.ts";
import { joinThreads } from "./lynx/threads.ts";
import type { Threads } from "./lynx/threads.ts";
import { ScreenElement } from "./screen-element.ts";
import { Tested } from "./tested-page.svelte.ts";
import TestedPage from "./TestedPage.svelte";

// Boundary: `TestPage` gives it the props it takes.
const PageOfTest = TestedPage as Component<PageProps>;

/** Where Lynx put an element, in `px` from the page's top left. */
export interface Box {
	readonly left: number;
	readonly top: number;
	readonly width: number;
	readonly height: number;
}

export interface PageOptions {
	readonly props: PageProps;
	readonly context: ReadonlyMap<unknown, unknown>;
	readonly globalProps: Record<string, unknown>;
	readonly initData: Record<string, unknown>;
	readonly systemInfo: Partial<SystemInfo>;
}

/** Answers a native method of `element`: what it returns is what `invoke` gives the app. */
export type NativeMethod = (
	params: Readonly<Record<string, unknown>>,
	element: ScreenElement,
) => unknown;

/** The copies for the main thread of the component and of the page around it. */
interface Copies {
	readonly page: Component<PageProps>;
	readonly component: Component<PageProps>;
}

const NOT_AWAITED =
	"The test ended while the page still worked: `await` every render, event and search.";

/** How many rows of a list a test sees once it scrolled there. */
const ROWS_ON_SCREEN = 10;

/** A page that keeps changing never settles: an endless `requestAnimationFrame` is one. */
const MOST_TURNS = 50;

/** The page a test renders, on both threads of a fake Lynx. */
export class TestPage {
	readonly engine: TestEngine = new TestEngine();
	readonly tested: Tested;
	private readonly threads: Threads;
	private readonly boxes = new WeakMap<TestElement, Box>();
	private readonly methods = new Map<string, NativeMethod>();
	/** How many messages went from the background to the main thread. */
	private sent = 0;

	private hasEnded = false;

	constructor(component: Component<PageProps>, copies: Copies, options: PageOptions) {
		const tested = new Tested(component, options.props, options.context);
		setSystemInfo(options.systemInfo);
		this.tested = tested;
		this.engine.answer = (element, method, params) => this.answered(element, method, params);
		this.threads = joinThreads({
			engine: this.engine,
			App: PageOfTest,
			props: { tested },
			ServerApp: copies.page,
			serverProps: {
				tested: { component: copies.component, context: tested.context, props: tested.props },
			},
			globalProps: options.globalProps,
			initData: options.initData,
			send: (params, deliver) => {
				this.sent++;
				deliver(params);
			},
			// As on a phone: the main thread draws the first frame while the background still loads.
			startsLate: true,
		});
		this.threads.renderPage();
		this.threads.startBackground();
	}

	/**
	 * Waits until both threads have nothing more to do, and throws what the page reported. A timer or
	 * a request of the app's own isn't waited for.
	 */
	async settled(): Promise<void> {
		for (let quiet = 0, turns = 0; quiet < 2 && turns < MOST_TURNS; turns++) {
			if (this.hasEnded) throw new Error(NOT_AWAITED);
			const before = this.progress();
			flushSync();
			this.threads.sendNow();
			this.threads.runFrame();
			this.publish(this.engine.ownEvents.splice(0));
			const isBusy = [runAppFrame(), this.threads.runIdle()].includes(true);
			await realWait(0);
			quiet = isBusy || this.progress() !== before ? 0 : quiet + 1;
		}
		this.throwReported();
	}

	/** The user touches the element, or Lynx tells the element of something. */
	send(
		element: TestElement,
		name: string,
		detail: object,
		how: { readonly isTouch: boolean; readonly fields?: object },
	): void {
		this.publish(this.engine.deliver(element, name, detail, how));
	}

	/** Puts `ROWS_ON_SCREEN` rows of a `<list>` on the screen, from the one at `first`. */
	scrollToRow(list: TestList, first: number): void {
		list.scrollTo(first, ROWS_ON_SCREEN);
		this.engine.__FlushElementTree(this.engine.page, {});
	}

	layOut(element: TestElement, box: Box): void {
		this.boxes.set(element, box);
	}

	boxOf(element: TestElement): Box {
		return this.boxes.get(element) ?? { left: 0, top: 0, width: 0, height: 0 };
	}

	answer(method: string, answer: NativeMethod): void {
		this.methods.set(method, answer);
	}

	updateInitData(data: Record<string, unknown>): void {
		this.threads.updateData(data);
	}

	updateGlobalProps(globalProps: Record<string, unknown>): void {
		this.threads.updateGlobalProps(globalProps);
	}

	sendFromHost(name: string, args: readonly unknown[]): void {
		this.threads.sendFromHost(name, ...args);
	}

	reload(data: Record<string, unknown>): void {
		this.threads.reload(data);
	}

	end(): void {
		this.hasEnded = true;
		this.threads.destroy();
		dropAppFrames();
		setSystemInfo();
	}

	private publish(events: readonly SentEvent[]): void {
		for (const { handlerName, data } of events) {
			this.threads.publishEvent(handlerName, data);
		}
	}

	/** Grows with all that happens on either thread. */
	private progress(): number {
		return this.sent + this.threads.toBackground.length + this.threads.flushes.length;
	}

	private answered(element: TestElement, method: string, params: object): unknown {
		const own = this.methods.get(method);
		// Boundary: the app gave `invoke` these params as an object.
		if (own !== undefined) return own(params as Record<string, unknown>, ScreenElement.of(element));
		if (method !== "boundingClientRect") return undefined;
		return rectOf(this.boxOf(element));
	}

	private throwReported(): void {
		const { reported, warnings } = this.threads;
		const problems = [
			...reported.background.splice(0),
			...reported.mainThread.splice(0),
			...warnings.splice(0).map((text) => new Error(text)),
		];
		if (problems.length === 1) throw problems[0];
		if (problems.length > 1) {
			throw new AggregateError(problems, problems.map((problem) => String(problem)).join("\n"));
		}
	}
}

/** A box as Lynx gives it. */
export function rectOf({ left, top, width, height }: Box): Box & { right: number; bottom: number } {
	return { left, top, width, height, right: left + width, bottom: top + height };
}

/** The page that runs: a Lynx view shows one at a time. */
let current: TestPage | undefined;
/** Counts the pages that were asked for or ended, to know a page that comes too late. */
let turn = 0;
let isStarting = false;

export function currentPage(): TestPage {
	if (current === undefined) throw new Error("No page is rendered: call `await render(…)` first.");
	return current;
}

export async function startCurrentPage(
	component: Component<PageProps>,
	options: PageOptions,
): Promise<TestPage> {
	if (current !== undefined || isStarting) {
		throw new Error("A page is rendered already: call its `unmount()` first.");
	}
	turn++;
	const mine = turn;
	isStarting = true;
	const [page, copy] = await Promise.all([mainThreadCopy(PageOfTest), mainThreadCopy(component)]);
	if (mine !== turn) throw new Error(NOT_AWAITED);
	isStarting = false;
	current = new TestPage(component, { page, component: copy }, options);
	try {
		await current.settled();
	} catch (error) {
		if (mine === turn) {
			cleanup();
		}
		throw error;
	}
	return current;
}

/** Ends the page, if one runs. The setup file calls it after each test. */
export function cleanup(): void {
	const page = current;
	current = undefined;
	turn++;
	isStarting = false;
	page?.end();
}
