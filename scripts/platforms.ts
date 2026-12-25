// The platforms the primitives render on, each with its binding. Scripts read their lists from
// here: a new platform is one more name in `PlatformName`, and the compiler then points at every
// table that needs an entry for it.

/** A platform the primitives render on, by its word in a manifest's `runsOn`. */
export type PlatformName = "web" | "lynx" | "opentui";

/** The folder name of a platform's primitives package. */
export type PlatformPackage = `primitives-${PlatformName}`;

/** A package that runs Svelte on a platform, the only kind that touches Svelte's renderer API. */
interface Binding {
	readonly name: string;
	readonly folder: string;
}

/** Each platform's binding; the web needs none. */
export const PLATFORMS: { readonly [Name in PlatformName]: Binding | null } = {
	web: null,
	lynx: { name: "@sohedra/svelte-lynx", folder: "packages/binding-lynx" },
	opentui: { name: "@sohedra/svelte-opentui", folder: "packages/binding-opentui" },
};

export const BINDINGS: readonly Binding[] = Object.values(PLATFORMS).filter(
	(binding): binding is Binding => binding !== null,
);

/** Each platform's primitives package, whose entry is the public API users import. */
export const PLATFORM_PACKAGES: readonly PlatformPackage[] =
	// Boundary: `Object.keys` types its result as `string[]`; these are PLATFORMS' own keys.
	(Object.keys(PLATFORMS) as PlatformName[]).map((name) => `primitives-${name}` as const);
