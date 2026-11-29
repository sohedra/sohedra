// The kernel's null objects: what a part reads where no provider set a context.
import { CspStore } from "./kernel-csp.js";
import { DirectionStore } from "./kernel-direction.js";

/** The Content Security Policy settings outside any provider: no nonce, style elements rendered. */
export const DEFAULT_CSP = new CspStore(() => ({}));

/** The text direction outside any provider. */
export const LTR = new DirectionStore(() => "ltr");
