import fs from "node:fs";
import { pathToFileURL } from "node:url";

import { HeadlessLynxView, LynxEnv } from "@lynx-js/node-lynx";
import { expect } from "@rstest/core";

/** Whether Lynx's own engine comes for this machine. */
export const HAS_ENGINE: boolean = ["darwin-arm64", "linux-x64"].includes(
	`${process.platform}-${process.arch}`,
);

/** An element, as Lynx's DevTool describes it: `attributes` has each name before its value. */
interface DomNode {
	readonly nodeId: number;
	readonly nodeName: string;
	readonly attributes?: readonly string[];
	readonly children?: readonly DomNode[];
}

/** An element's border box on the page, in px. */
interface Box {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/**
 * A built page in Lynx's own engine, inside Node and without a window. It is the engine of desktop
 * apps: phones have another.
 */
export class RealPage {
	/** What the engine reported, such as an error of the app. */
	readonly reported: string[] = [];
	private readonly view: HeadlessLynxView;
	// The engine's answers wake Node only when a timer ends.
	private readonly ticking = setInterval(() => {}, 5);

	private constructor() {
		// It turns on DevTool, which `ask` needs: on Linux it is off. DevTool listens on port 8901, for
		// other machines too, until the test file ends; nothing turns that off.
		LynxEnv.init();
		LynxEnv.setLogLevel("silent");
		this.view = new HeadlessLynxView({
			width: 400,
			height: 600,
			devicePixelRatio: 1,
			onErrorOccurred: (...error) => this.reported.push(JSON.stringify(error)),
		});
	}

	/** Opens the bundle `file`, until its first frame is drawn. */
	static async open(file: string): Promise<RealPage> {
		const page = new RealPage();
		try {
			await page.view.loadTemplate(fs.readFileSync(file), { url: pathToFileURL(file).href });
			await page.view.waitForFrame();
			await page.ask("DOM.enable");
		} catch (error) {
			page.close();
			throw error;
		}
		return page;
	}

	/** The page's texts, from its start to its end. */
	async texts(): Promise<string[]> {
		const elements = await this.elements();
		return elements.map((path) => textOf(path.at(-1))).filter((text) => text !== undefined);
	}

	/** Taps the middle of `text`, where the engine finds what is there. */
	async tap(text: string): Promise<void> {
		const { x, y, width, height } = await this.box("text", text);
		const at = {
			x: Math.round(x + width / 2),
			y: Math.round(y + height / 2),
			button: "left",
		};
		await this.ask("Input.emulateTouchFromMouseEvent", { ...at, type: "mousePressed" });
		await this.ask("Input.emulateTouchFromMouseEvent", { ...at, type: "mouseReleased" });
	}

	/** The box of the innermost `<name>` around `text`. */
	async box(name: string, text: string): Promise<Box> {
		const path = await this.pathTo(text);
		const { nodeId } = path.findLast(({ nodeName }) => nodeName.toLowerCase() === name)!;
		// Boundary: DevTool's answer to this question.
		const { model } = (await this.ask("DOM.getBoxModel", { nodeId })) as {
			readonly model: { readonly border: readonly number[] };
		};
		const [x = 0, y = 0, , , right = 0, bottom = 0] = model.border;
		return { x, y, width: right - x, height: bottom - y };
	}

	close(): void {
		clearInterval(this.ticking);
		this.view.destroy();
	}

	/** Every element, each as the path from the root to it. */
	private async elements(): Promise<DomNode[][]> {
		// Boundary: DevTool's answer to this question.
		const { root } = (await this.ask("DOM.getDocument", { depth: -1 })) as {
			readonly root: DomNode;
		};
		const within = (path: DomNode[]): DomNode[][] => [
			path,
			...(path.at(-1)!.children ?? []).flatMap((child) => within([...path, child])),
		];
		return within([root]);
	}

	private async pathTo(text: string): Promise<DomNode[]> {
		await expect.poll(() => this.texts()).toContain(text);
		const elements = await this.elements();
		return elements.find((path) => textOf(path.at(-1)) === text)!;
	}

	private async ask(method: string, params: object = {}): Promise<unknown> {
		const answer = await this.view.invokeCDPFromSDK(JSON.stringify({ id: 1, method, params }));
		const { result, error } = JSON.parse(answer) as { result?: unknown; error?: unknown };
		if (error !== undefined) throw new Error(`${method}: ${JSON.stringify(error)}`);
		return result;
	}
}

function textOf(element: DomNode | undefined): string | undefined {
	const { attributes = [] } = element ?? {};
	const at = attributes.findIndex((name, index) => index % 2 === 0 && name === "text");
	return at === -1 ? undefined : attributes[at + 1];
}
