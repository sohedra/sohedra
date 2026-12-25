/**
 * Styles by their CSS names, as `margin-left` or `marginLeft`. `offset`, from 0 to 1, says when they
 * apply: without one, keyframes are spread evenly. `easing` is for the way to the next keyframe.
 */
export type Keyframe = Readonly<Record<string, string | number>>;

/** How an animation runs, in the web's names. */
export interface AnimationOptions {
	/** In milliseconds. */
	readonly duration?: number;
	/** In milliseconds. One below zero starts it partway. */
	readonly delay?: number;
	/** How many times it runs; `Infinity` runs it until it is canceled. */
	readonly iterations?: number;
	readonly direction?: "normal" | "reverse" | "alternate" | "alternate-reverse";
	/** A CSS timing function, `linear` without one. */
	readonly easing?: string;
	/** Whether the first keyframe shows during the delay, and the last one after the end. */
	readonly fill?: "none" | "forwards" | "backwards" | "both";
}

/** An animation's timing under Lynx's names (`FOREACH_ALL_ANIMATIONAPI_PROPERTY`). */
export interface LynxTiming {
	readonly duration: number;
	readonly delay: number;
	readonly iterations: number | "infinite";
	readonly direction: string;
	readonly easing: string;
	readonly fill: string;
	readonly "play-state": "running";
}

/** Keyframes by when they apply: `"50%"`. */
export type LynxKeyframes = Readonly<Record<string, Readonly<Record<string, string | number>>>>;

/** The keyframes as Lynx reads them. Throws for fewer than two, which Lynx ignores without a word. */
export function lynxKeyframes(keyframes: readonly Keyframe[]): LynxKeyframes {
	const offsets = offsetsOf(keyframes);
	const byOffset: Record<string, Record<string, string | number>> = {};
	for (const [index, keyframe] of keyframes.entries()) {
		const key = `${(offsets[index] ?? 0) * 100}%`;
		byOffset[key] = { ...byOffset[key], ...lynxStyles(keyframe) };
	}
	if (Object.keys(byOffset).length < 2) {
		throw new TypeError("animate needs at least two keyframes, with an offset each of its own.");
	}
	return byOffset;
}

/** The options as Lynx reads them; a number is the duration. */
export function lynxTiming(options: AnimationOptions | number): LynxTiming {
	const given = typeof options === "number" ? { duration: options } : options;
	const { iterations = 1 } = given;
	return {
		duration: given.duration ?? 0,
		delay: given.delay ?? 0,
		// JSON, as which it crosses the threads, has no `Infinity`.
		iterations: iterations === Infinity ? "infinite" : iterations,
		direction: given.direction ?? "normal",
		easing: given.easing ?? "linear",
		fill: given.fill ?? "none",
		"play-state": "running",
	};
}

/** When each keyframe applies: one without an offset goes evenly between those around it. */
function offsetsOf(keyframes: readonly Keyframe[]): number[] {
	const last = keyframes.length - 1;
	const given = keyframes.map(({ offset }, index) => {
		if (typeof offset === "number") return offset;
		if (index === 0) return 0;
		return index === last ? 1 : null;
	});
	const offsets: number[] = [];
	let before = 0;
	for (const [index, offset] of given.entries()) {
		if (offset === null) {
			const steps = given.slice(index).findIndex((each) => each !== null);
			const after = given[index + steps] ?? 1;
			before += (after - before) / (steps + 1);
		} else {
			before = offset;
		}
		offsets.push(before);
	}
	return offsets;
}

function lynxStyles(keyframe: Keyframe): Record<string, string | number> {
	const styles: Record<string, string | number> = {};
	for (const [name, value] of Object.entries(keyframe)) {
		if (name === "easing") {
			styles["animation-timing-function"] = value;
		} else if (name !== "offset") {
			styles[cssName(name)] = value;
		}
	}
	return styles;
}

/** Lynx knows a keyframe's styles by their CSS names alone. */
function cssName(name: string): string {
	if (name.startsWith("--")) return name;
	return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}
