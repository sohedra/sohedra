// The package ships no types.
declare module "@ungap/structured-clone" {
	export function serialize(value: unknown): readonly unknown[];
	export function deserialize(serialized: readonly unknown[]): unknown;
}
