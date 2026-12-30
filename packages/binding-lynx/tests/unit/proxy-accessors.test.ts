import { types } from "node:util";

import { describe, expect, it } from "@rstest/core";

import { fillProxyAccessors } from "../../src/shared/proxy-accessors.ts";

type Describe = (target: object, key: PropertyKey) => PropertyDescriptor | undefined;

const real = Object.getOwnPropertyDescriptor as Describe;

/** Android's engine: a Proxy's accessor comes back as a value, `undefined`. */
const onAndroid: Describe = (target, key) => {
	const found = real(target, key);
	if (!types.isProxy(target) || found === undefined || "value" in found) return found;
	const { enumerable, configurable } = found;
	return { value: undefined, writable: false, enumerable, configurable } as PropertyDescriptor;
};

/** Android's built-ins once they are filled. */
function filled() {
	const scope = { Object: { getOwnPropertyDescriptor: onAndroid }, Proxy };
	fillProxyAccessors(scope as unknown as typeof globalThis);
	return { Filled: scope.Proxy, describeOwn: scope.Object.getOwnPropertyDescriptor };
}

const accessor = { get: () => 1, set: () => {}, enumerable: true, configurable: true };
const trap = { getOwnPropertyDescriptor: () => ({ ...accessor }) };

describe("fillProxyAccessors", () => {
	it("gives the accessors a trap answers with", () => {
		const { Filled, describeOwn } = filled();
		expect(describeOwn(new Filled({}, trap), "a")).toEqual(accessor);
		expect(describeOwn(Filled.revocable({}, trap).proxy, "a")).toEqual(accessor);
	});

	it("leaves every other answer as it is", () => {
		const { Filled, describeOwn } = filled();
		const value = { value: undefined, writable: true, enumerable: true, configurable: true };
		const plain = { getOwnPropertyDescriptor: () => value };
		const none = { getOwnPropertyDescriptor: () => undefined };
		expect(describeOwn(new Filled({}, plain), "a")).toEqual(value);
		expect(describeOwn(new Filled({ a: 1 }, {}), "a")).toEqual({ ...value, value: 1 });
		expect(describeOwn(new Filled({}, none), "a")).toBeUndefined();
		expect(describeOwn({ a: undefined }, "a")).toEqual(value);
		expect(() => describeOwn(new Filled(Object.freeze({}), trap), "a")).toThrow(TypeError);
	});

	it("asks a trap once, and hears it through a Proxy of a Proxy", () => {
		const { Filled, describeOwn } = filled();
		const asked: PropertyKey[] = [];
		const counting = {
			getOwnPropertyDescriptor(target: object, key: PropertyKey) {
				asked.push(key);
				return Object.hasOwn(target, "own") ? { ...accessor } : undefined;
			},
		};
		const inner = new Filled({ own: 1 }, counting);
		expect(describeOwn(new Filled(inner, {}), "a")).toEqual(accessor);
		expect(asked).toEqual(["a"]);
		// The outer trap answers, whatever the inner one says to what it asks and to the engine's check.
		const outer = {
			getOwnPropertyDescriptor(target: object, key: PropertyKey) {
				describeOwn(target, key);
				return { value: undefined, writable: true, enumerable: true, configurable: true };
			},
		};
		expect(describeOwn(new Filled(inner, outer), "a")).toHaveProperty("writable", true);
		const throwing = {
			getOwnPropertyDescriptor() {
				throw new RangeError("no");
			},
		};
		expect(() => describeOwn(new Filled({}, throwing), "a")).toThrow(RangeError);
		expect(describeOwn(new Filled({}, trap), "a")).toEqual(accessor);
	});

	it("leaves a handler its own state, and takes a frozen one", () => {
		const { Filled, describeOwn } = filled();
		class Counting {
			#reads = 0;
			seen = 0;
			get() {
				this.seen += 1;
				return (this.#reads += 1);
			}
			getOwnPropertyDescriptor() {
				return { ...accessor };
			}
		}
		const handler = new Counting();
		const [one, two] = [new Filled({}, handler), new Filled({}, handler)] as { a: number }[];
		expect([one!.a, two!.a, handler.seen]).toEqual([1, 2, 2]);
		expect(describeOwn(one!, "a")).toEqual(accessor);
		const frozen = Object.freeze({ get: () => "read", ...trap });
		const still = new Filled({}, frozen) as { a: string };
		expect(still.a).toBe("read");
		expect(describeOwn(still, "a")).toEqual(accessor);
	});

	it("puts a constructor in Proxy's place", () => {
		const { Filled } = filled();
		expect(Filled.name).toBe("Proxy");
		expect(Filled).toHaveLength(2);
		expect(() => (Filled as unknown as (...args: object[]) => object)({}, {})).toThrow(TypeError);
	});

	it("puts nothing on an engine that gives them", () => {
		const before = [Proxy, Object.getOwnPropertyDescriptor];
		fillProxyAccessors(globalThis);
		expect([Proxy, Object.getOwnPropertyDescriptor]).toEqual(before);
	});
});
