import { describe, expect, it } from "vitest";

import { drawOtpField } from "../../kit/kit-otp-field.js";

describe("OTPField.Input", () => {
	describe("while a code is typed", () => {
		it("moves on with each character, up to the last slot", async () => {
			const { enter, type, slots, told } = await drawOtpField();
			await enter();
			await type("12");
			expect(slots()).toBe("12-[_]_");
			await type("34");
			expect(slots()).toBe("12-3[4]");
			expect(told()).toEqual([
				'"1":input-change',
				'"12":input-change',
				'"123":input-change',
				'"1234":input-change',
				'complete "1234":input-change',
			]);
		});

		it("replaces the character it is on, and moves on over the same one", async () => {
			const { enter, type, slots, told } = await drawOtpField({ value: "1234" });
			await enter(1);
			await type("9");
			expect(slots()).toBe("19-[3]4");
			told();
			await type("3");
			expect(slots()).toBe("19-3[4]");
			await type("4");
			expect(slots()).toBe("19-3[4]");
			expect(told()).toEqual([]);
		});

		it("takes no other character, tells the app of it, and stays", async () => {
			const { enter, type, slots, told } = await drawOtpField({ value: "12" });
			await enter(1);
			await type("a ");
			expect(slots()).toBe("1[2]-__");
			expect(told()).toEqual(['invalid "a":input-change']);
		});
	});

	describe("deletes", () => {
		it("its character with Backspace and moves back, also from an empty slot", async () => {
			const { enter, press, slots, told } = await drawOtpField({ value: "123" });
			await enter(3);
			await press("Back");
			expect(slots()).toBe("12-[_]_");
			await press("Back");
			expect(slots()).toBe("1[_]-__");
			expect(told()).toEqual(['"12":keyboard', '"1":keyboard']);
			await enter(0);
			await press("Back");
			expect(slots()).toBe("[_]_-__");
			told();
			await press("Back");
			expect(told()).toEqual([]);
		});

		it("its character with Delete, and the ones after it move up", async () => {
			const { enter, press, slots } = await drawOtpField({ value: "1234" });
			await enter(1);
			await press("Delete");
			expect(slots()).toBe("1[3]-4_");
		});

		it("the whole code with Ctrl and Backspace", async () => {
			const { enter, press, slots } = await drawOtpField({ value: "1234" });
			await enter(3);
			await press("Back", { ctrl: true });
			expect(slots()).toBe("[_]_-__");
		});
	});

	describe("moves", () => {
		it("with the arrows, never past the end of the code", async () => {
			const { enter, press, slots } = await drawOtpField({ value: "12" });
			await enter(1);
			await press("Left");
			await press("Left");
			expect(slots()).toBe("[1]2-__");
			for (let i = 0; i < 4; i++) {
				await press("Right");
			}
			expect(slots()).toBe("12-[_]_");
		});

		it("to the first slot with Home and Up, and to the end of the code with End and Down", async () => {
			const { enter, press, slots } = await drawOtpField({ value: "12" });
			await enter(1);
			const seen: string[] = [];
			for (const key of ["Home", "End", "Up", "Down"] as const) {
				await press(key);
				seen.push(slots());
			}
			expect(seen).toEqual(["[1]2-__", "12-[_]_", "[1]2-__", "12-[_]_"]);
		});

		it("the other way with Left and Right in right-to-left text", async () => {
			const { enter, press, slots } = await drawOtpField({ value: "12", direction: "rtl" });
			await enter(0);
			await press("Left");
			expect(slots()).toBe("1[2]-__");
			await press("Right");
			expect(slots()).toBe("[1]2-__");
		});
	});

	describe("from a paste", () => {
		it("takes a whole code, without what is around its digits", async () => {
			const { enter, paste, slots, told } = await drawOtpField();
			await enter();
			await paste("12 34\n");
			expect(slots()).toBe("12-3[4]");
			expect(told()).toEqual(['"1234":input-paste', 'complete "1234":input-paste']);
		});

		it("takes as much as there are slots, and tells the app of the rest", async () => {
			const { enter, paste, slots, told } = await drawOtpField({ value: "12" });
			await enter(1);
			await paste("3a4567");
			expect(slots()).toBe("13-4[5]");
			expect(told()[0]).toBe('invalid "3a4567":input-paste');
		});

		it("changes nothing for a text without a digit", async () => {
			const { enter, paste, slots, told } = await drawOtpField({ value: "12" });
			await enter(1);
			await paste("code");
			expect(slots()).toBe("1[2]-__");
			expect(told()).toEqual(['invalid "code":input-paste']);
		});

		it("says that the code is complete once more for the same code", async () => {
			const { enter, paste, told } = await drawOtpField({ value: "1234" });
			await enter(0);
			await paste("1234");
			expect(told()).toEqual(['complete "1234":input-paste']);
		});
	});

	describe("pressed with the mouse", () => {
		it("takes focus where it has a character, and else hands it to the end of the code", async () => {
			const { click, slots } = await drawOtpField({ value: "12" });
			await click("slot 0");
			expect(slots()).toBe("[1]2-__");
			await click("slot 3");
			expect(slots()).toBe("12-[_]_");
		});

		it("takes no focus while the app prevents it", async () => {
			const { click, focused } = await drawOtpField({
				slot: { onMouseDown: (event) => event.preventDefault() },
			});
			await click("slot 0");
			expect(focused()).toBeNull();
		});
	});

	it("is one stop for Tab with the others: the end of the code, or the slot that has focus", async () => {
		const { focus, press, settle, focused } = await drawOtpField({ value: "12" });
		await focus("before");
		await press("Tab");
		expect(focused()).toBe("slot 2");
		await press("Home");
		await press("Tab");
		expect(focused()).toBe("note");
		await settle();
		await press("Tab", { shift: true });
		expect(focused()).toBe("slot 2");
		await press("Tab", { shift: true });
		expect(focused()).toBe("before");
	});

	it("moves, but takes and deletes nothing, while it is read-only", async () => {
		const { enter, press, type, paste, slots, told } = await drawOtpField({
			value: "12",
			readOnly: true,
		});
		await enter(0);
		await press("Right");
		await type("9");
		await press("Back");
		await press("Delete");
		await paste("99");
		expect(slots()).toBe("1[2]-__");
		expect(told()).toEqual([]);
	});

	it("lets go of the keys once it is disabled, and takes no focus then", async () => {
		const { props, act, enter, click, press, type, focused, slots, told } = await drawOtpField({
			value: "12",
		});
		await enter(1);
		props.disabled = true;
		await act();
		await type("9");
		await press("Enter");
		await click("slot 0");
		expect(focused()).toBeNull();
		expect(slots()).toBe("12-__");
		expect(told()).toEqual([]);
	});

	it("leaves keys and pastes to an app that prevents their default", async () => {
		const { enter, type, press, paste, told } = await drawOtpField({
			value: "12",
			slot: {
				onKeyDown: (key) => key.preventDefault(),
				onPaste: (event) => event.preventDefault(),
			},
		});
		await enter(1);
		await type("9");
		await press("Back");
		await press("Enter");
		await paste("99");
		expect(told()).toEqual([]);
	});

	it.each([
		{ name: "its character", props: {}, shown: "12-__" },
		{ name: "a bullet for it with `mask`", props: { mask: true }, shown: "••-__" },
	])("shows $name by itself", async ({ props, shown }) => {
		const { screen, boxOf } = await drawOtpField({ value: "12", drawsItself: true, ...props });
		const [x, y] = boxOf("code");
		expect(screen()[y]!.slice(x).padEnd(5, "_")).toBe(shown);
	});
});
