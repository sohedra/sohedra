// OTPField's context: defined here, on the web, and typed for the web. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { OTPFieldStore } from "@sohedra/primitives-core/otp-field";

import type { WebTypes } from "../../foundation/kernel/index.js";

/** The OTP field a slot sits in: OTPField.Root sets its store. */
export const OTPFieldRootContext = defineContext<OTPFieldStore<WebTypes>>("OTPField.Root");
