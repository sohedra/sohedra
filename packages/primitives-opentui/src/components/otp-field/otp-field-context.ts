// OTPField's context: defined here, and typed for the terminal. Core never reads a context.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type { OTPFieldStore } from "@sohedra/primitives-core/otp-field";

import type { OpenTUITypes } from "../../foundation/kernel/index.js";

/** The OTP field a slot sits in: OTPField.Root sets its store. */
export const OTPFieldRootContext = defineContext<OTPFieldStore<OpenTUITypes>>("OTPField.Root");
