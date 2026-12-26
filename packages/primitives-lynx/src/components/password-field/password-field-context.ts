// PasswordField's contexts: defined here, and typed for Lynx. Core never reads a
// context.
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";
import type {
	PasswordFieldRootView,
	PasswordFieldToggleIndicatorToggleView,
} from "@sohedra/primitives-core/password-field";

import type { LynxTypes } from "../../foundation/kernel/index.js";

/** The password field a part sits in: PasswordField.Root sets its store. */
export const PasswordFieldRootContext =
	defineContext<PasswordFieldRootView<LynxTypes>>("PasswordField.Root");

/** The toggle an indicator sits in: PasswordField.Toggle sets its store. */
export const PasswordFieldToggleContext =
	defineContext<PasswordFieldToggleIndicatorToggleView>("PasswordField.Toggle");
