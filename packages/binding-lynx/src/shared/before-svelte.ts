// Each thread's bootstrap imports this first: Svelte takes the built-ins it uses as it loads.
import { fillProxyAccessors } from "./proxy-accessors.ts";

fillProxyAccessors(globalThis);
