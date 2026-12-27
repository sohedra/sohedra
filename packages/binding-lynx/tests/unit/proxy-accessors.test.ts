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
