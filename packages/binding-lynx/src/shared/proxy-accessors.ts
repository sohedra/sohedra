type Describe = (target: object, key: PropertyKey) => PropertyDescriptor | undefined;

type Trap = NonNullable<ProxyHandler<object>["getOwnPropertyDescriptor"]>;

/**
 * Has `Object.getOwnPropertyDescriptor` give the `get` and `set` that a Proxy's trap answers with:
 * Android's engine gives a value, `undefined`, in their place. Svelte looks a component's props up
 * through such a Proxy when they have a spread, and without its `set` a `bind:` writes nothing back.
 *
 * @workaround proxy-accessors kind=lynx-bug upstream=https://github.com/lynx-family/primjs/pull/573 delete-when="the engine of the oldest Lynx a bundle runs on gives a Proxy's accessors"
 */
export function fillProxyAccessors(scope: Pick<typeof globalThis, "Object" | "Proxy">): void {
	const { Object: builtIns, Proxy: NativeProxy } = scope;
	const native = builtIns.getOwnPropertyDescriptor as Describe;
	if (givesAccessors(NativeProxy, native)) return;

	/**
	 * What the first trap answered while `describe` asks: `null` until one did, `undefined` while it
	 * doesn't ask. Not a `WeakMap` by proxy: Android's engine never frees an entry that leads to its key.
	 */
	let answer: { readonly own: PropertyDescriptor | undefined } | null | undefined;
	const hearing = new WeakSet<Trap>();
	/**
	 * `handler`, telling what its trap answers. Its own trap is replaced, as a copy of it would have none of
	 * its state: only a frozen one gets a copy.
	 */
	function heard(handler: ProxyHandler<object>): ProxyHandler<object> {
		const trap = handler?.getOwnPropertyDescriptor;
		if (!trap || hearing.has(trap)) return handler;
		const telling: Trap = function (this: ProxyHandler<object>, target, key) {
			const before = answer;
			// What the trap itself asks is not the answer.
			answer = undefined;
			const own = trap.call(this, target, key);
			answer = before === null ? { own } : before;
			return own;
		};
		hearing.add(telling);
		if (Reflect.set(handler, "getOwnPropertyDescriptor", telling)) return handler;
		return Object.create(handler, { getOwnPropertyDescriptor: { value: telling } });
	}
	const describe: Describe = (target, key) => {
		const before = answer;
		answer = null;
		try {
			const described = native(target, key);
			const own = (answer as { own?: PropertyDescriptor } | null)?.own;
			const isLost = described && "value" in described && described.value === undefined;
			if (!isLost || !own || !("get" in own || "set" in own)) return described;
			const { enumerable, configurable } = described;
			return { get: own.get, set: own.set, enumerable, configurable } as PropertyDescriptor;
		} finally {
			answer = before;
		}
	};
	const FilledProxy = function Proxy(target: object, handler: ProxyHandler<object>): object {
		if (!new.target) throw new TypeError("Constructor Proxy requires 'new'");
		return new NativeProxy(target, heard(handler));
	};
	const revocable = (target: object, handler: ProxyHandler<object>) => {
		return NativeProxy.revocable(target, heard(handler));
	};
	put(FilledProxy, "revocable", revocable);
	put(scope, "Proxy", FilledProxy);
	put(builtIns, "getOwnPropertyDescriptor", describe);
}

/** Puts `value` on `owner` as a built-in is. */
function put(owner: object, name: string, value: unknown): void {
	Object.defineProperty(owner, name, {
		value,
		writable: true,
		enumerable: false,
		configurable: true,
	});
}

/** Whether `describe` gives the accessor that a Proxy's trap answers with. */
function givesAccessors(NativeProxy: ProxyConstructor, describe: Describe): boolean {
	const get = () => 1;
	const trap = { getOwnPropertyDescriptor: () => ({ get, configurable: true }) };
	return describe(new NativeProxy({}, trap), "any")?.get === get;
}
