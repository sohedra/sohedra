// Places inset thumbs (`thumbAlignment="edge"`) and the indicator before hydration: rendered by the
// server inside the last thumb, it measures the control and the thumbs, sets each thumb's position
// and the indicator's variables, and makes them visible.
import {
	SLIDER_CONTROL_ATTRIBUTE,
	SLIDER_INDICATOR_ATTRIBUTE,
	SLIDER_INSET_VARIABLES,
	SliderRootDataAttributes,
} from "./slider-attributes.js";

const ORIENTATION = SliderRootDataAttributes.orientation;
const { position: POSITION, startPosition: START, endPosition: END } = SLIDER_INSET_VARIABLES;
const SIZE = SLIDER_INSET_VARIABLES.relativeSize;

/** The pre-hydration script, as minified JavaScript. */
// prettier-ignore
const SLIDER_THUMB_PREHYDRATION_SCRIPT = `!function(){const t=document.currentScript?.parentElement;if(!t)return;const e=t.closest("[${SLIDER_CONTROL_ATTRIBUTE}]");if(!e)return;const r=e.querySelector("[${SLIDER_INDICATOR_ATTRIBUTE}]"),i=e.getBoundingClientRect(),n="vertical"===e.getAttribute("${ORIENTATION}")?"height":"width",o=e.querySelectorAll('input[type="range"]'),l=o.length>1,s=o.length-1;let a=null,u=null;for(let t=0;t<o.length;t+=1){const e=o[t],y=parseFloat(e.getAttribute("value")??"");if(Number.isNaN(y))return;const c=e.parentElement;if(!c)return;const p=parseFloat(e.getAttribute("max")??"100"),g=parseFloat(e.getAttribute("min")??"0"),b=c?.getBoundingClientRect(),d=i[n]-b[n],m=100*(y-g)/(p-g),v=(b[n]/2+d*m/100)/i[n]*100;c.style.setProperty("${POSITION}",\`\${v}%\`),Number.isFinite(v)&&(c.style.removeProperty("visibility"),r&&(0===t?(a=v,r.style.setProperty("${START}",\`\${v}%\`),l||r.style.removeProperty("visibility")):t===s&&(u=v-(a??0),r.style.setProperty("${END}",\`\${v}%\`),r.style.setProperty("${SIZE}",\`\${u}%\`),r.style.removeProperty("visibility"))))}}();`;

const escapeAttribute = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** The `<script>` element carrying the pre-hydration script, with the CSP nonce when there is one. */
export function prehydrationScriptTag(nonce: string | undefined): string {
	const nonceAttribute = nonce === undefined ? "" : ` nonce="${escapeAttribute(nonce)}"`;
	return `<script${nonceAttribute}>${SLIDER_THUMB_PREHYDRATION_SCRIPT}</script>`;
}
