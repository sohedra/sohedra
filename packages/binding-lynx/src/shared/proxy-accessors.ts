type Describe = (target: object, key: PropertyKey) => PropertyDescriptor | undefined;

/** What a Proxy with a `getOwnPropertyDescriptor` trap was made of. */
interface Parts {
	readonly target: object;
	readonly handler: ProxyHandler<object>;
}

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

	const known = new WeakMap<object, Parts>();
	function keep(proxy: object, target: object, handler: ProxyHandler<object>): void {
		if ("getOwnPropertyDescriptor" in handler) {
			known.set(proxy, { target, handler });
		}
	}
	const describe: Describe = (target, key) => {
		const described = native(target, key);
		if (described === undefined || !("value" in described) || described.value !== undefined) {
			return described;
		}
		const parts = known.get(target);
		const own = parts?.handler.getOwnPropertyDescriptor?.(parts.target, key as string | symbol);
		if (own === undefined || !("get" in own || "set" in own)) return described;
		const { enumerable, configurable } = described;
		return { get: own.get, set: own.set, enumerable, configurable } as PropertyDescriptor;
	};
	const FilledProxy = function Proxy(target: object, handler: ProxyHandler<object>): object {
		if (!new.target) throw new TypeError("Constructor Proxy requires 'new'");
		const proxy = new NativeProxy(target, handler);
		keep(proxy, target, handler);
		return proxy;
	};
	const revocable = (target: object, handler: ProxyHandler<object>) => {
		const made = NativeProxy.revocable(target, handler);
		keep(made.proxy, target, handler);
		return made;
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
