import type { EventBindType } from "../common/lynx/event-bind-type.ts";
import type { ReplyMessage } from "../page/messages.ts";
import type { AnimateArguments } from "./animation.ts";
import type { PlainValue, SendableValue } from "./attribute-values.ts";
import type { LynxEvent } from "./event-names.ts";

/** What an element op does. `Operands` has what follows each in the stream. */
export const Op = {
	CreateElement: 1,
	CreateText: 2,
	SetText: 3,
	SetAttribute: 4,
	Insert: 5,
	Remove: 6,
	Release: 7,
	Invoke: 8,
	ComputedStyle: 9,
	QuerySelector: 10,
	QuerySelectorAll: 11,
	SetAttributeJson: 12,
	SetStyles: 13,
	Listen: 14,
	Unlisten: 15,
	Row: 16,
	Hold: 17,
	WholeRow: 18,
	Run: 19,
	Reply: 20,
	FreeFunction: 21,
	FreeRef: 22,
	SetValue: 23,
	Animate: 24,
	ControlAnimation: 25,
} as const;

export type Op = (typeof Op)[keyof typeof Op];

/** Style properties by their CSS names; `null` or `""` gives a property back to `style`. */
export type StyleProperties = Readonly<Record<string, string | number | null>>;

/** Ops about what is in a list's row: as they came, or the first frame's, still to be read. */
export type Piece = readonly unknown[] | UnreadPiece;

/** The ops of a row the first frame holds, read from its markup when the row is made. */
export interface UnreadPiece {
	/** The markup's length. */
	readonly size: number;
	read(): readonly unknown[];
}

/** The id of the page's root: Lynx's page element on the main thread. */
export const ROOT_ID = 1;

/** Each op's operands, in the order they are in the stream. */
export interface Operands {
	readonly [Op.CreateElement]: readonly [id: number, tag: string];
	readonly [Op.CreateText]: readonly [id: number, text: string];
	readonly [Op.SetText]: readonly [id: number, text: string];
	/** `null` removes the attribute. */
	readonly [Op.SetAttribute]: readonly [id: number, name: string, value: PlainValue];
	/** `beforeId` is 0 to go last. */
	readonly [Op.Insert]: readonly [parentId: number, id: number, beforeId: number];
	readonly [Op.Remove]: readonly [parentId: number, id: number];
	/** The id names nothing after this. */
	readonly [Op.Release]: readonly [id: number];
	/** Answered once the platform has laid out the patch, for an element `Hold` came for. */
	readonly [Op.Invoke]: readonly [id: number, call: number, method: string, paramsJson: string];
	readonly [Op.ComputedStyle]: readonly [id: number, call: number, name: string];
	readonly [Op.QuerySelector]: readonly [id: number, call: number, selector: string];
	readonly [Op.QuerySelectorAll]: readonly [id: number, call: number, selector: string];
	/** The value as JSON text, made when it was set. */
	readonly [Op.SetAttributeJson]: readonly [id: number, name: string, json: string];
	readonly [Op.SetStyles]: readonly [id: number, properties: StyleProperties];
	readonly [Op.Listen]: readonly [id: number, bindType: EventBindType, name: string];
	readonly [Op.Unlisten]: readonly [id: number, bindType: EventBindType, name: string];
	/** Ops about the row `id` of a list, which wait on the main thread until Lynx asks for the row. */
	readonly [Op.Row]: readonly [id: number, piece: Piece];
	/** All that is in the row `id`, in place of its elements when it is off screen, or its earlier pieces. */
	readonly [Op.WholeRow]: readonly [id: number, piece: readonly unknown[]];
	/** The element keeps a UI of its own, which a UI method needs. */
	readonly [Op.Hold]: readonly [id: number];
	/** Runs a main-thread function, `{ run, args }` as JSON text, once the patch is applied. */
	readonly [Op.Run]: readonly [call: number, json: string];
	/** Answers a call of a main-thread function. */
	readonly [Op.Reply]: readonly [reply: ReplyMessage];
	/** The background sends its function `id` no more, and is to be told when no function has it. */
	readonly [Op.FreeFunction]: readonly [id: number];
	/** Nothing on the background has the main-thread ref `id` anymore. */
	readonly [Op.FreeRef]: readonly [id: number];
	/** Sets a field's text, unless the user changed it since the background had it as `known`. */
	readonly [Op.SetValue]: readonly [id: number, text: string, known: string];
	/** Starts an animation. Answered when it ends. */
	readonly [Op.Animate]: readonly [id: number, call: number, start: AnimateArguments];
	readonly [Op.ControlAnimation]: readonly [id: number, control: AnimateArguments];
}

/** Adds an op to the end of the stream `ops`. */
export function writeOp<Code extends Op>(
	ops: unknown[],
	op: Code,
	...operands: Operands[Code]
): void {
	ops.push(op, ...operands);
}

/** Adds the op that sets an attribute. */
export function writeAttribute(
	ops: unknown[],
	id: number,
	name: string,
	value: SendableValue,
): void {
	if (typeof value === "object" && value !== null) {
		writeOp(ops, Op.SetAttributeJson, id, name, value.json);
	} else {
		writeOp(ops, Op.SetAttribute, id, name, value);
	}
}

/** Reads an element ops stream in the order it was written. */
export class OpReader {
	private readonly ops: readonly unknown[];
	private index = 0;

	constructor(ops: readonly unknown[]) {
		this.ops = ops;
	}

	get done(): boolean {
		return this.index >= this.ops.length;
	}

	op(): Op {
		// Boundary: the background writes each op's code before its operands.
		return this.ops[this.index++] as Op;
	}

	id(): number {
		// Boundary: the op's code says which of its operands are ids.
		return this.ops[this.index++] as number;
	}

	text(): string {
		// Boundary: the op's code says which of its operands are text.
		return this.ops[this.index++] as string;
	}

	piece(): Piece {
		// Boundary: the op's code says which of its operands are ops.
		return this.ops[this.index++] as Piece;
	}

	reply(): ReplyMessage {
		// Boundary: the op's code says which of its operands is a reply.
		return this.ops[this.index++] as ReplyMessage;
	}

	animateArguments(): AnimateArguments {
		// Boundary: the op's code says which of its operands are an animation's.
		return this.ops[this.index++] as AnimateArguments;
	}

	event(): LynxEvent {
		// Boundary: the op's writer gave the bind type of a `LynxEvent`.
		const bindType = this.text() as EventBindType;
		return { bindType, name: this.text() };
	}

	value(): unknown {
		return this.ops[this.index++];
	}
}
