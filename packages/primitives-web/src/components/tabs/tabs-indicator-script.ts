// Positions Tabs.Indicator before hydration: rendered by the server right after the indicator, it
// sets the indicator's CSS variables from the active tab's layout offset and size and shows it,
// retrying on resize until the tab can be measured.
import { TabsIndicatorCssVariables, TabsTabDataAttributes } from "./tabs-attributes.js";

const ACTIVE = TabsTabDataAttributes.active;
const {
	activeTabLeft: LEFT,
	activeTabRight: RIGHT,
	activeTabTop: TOP,
	activeTabBottom: BOTTOM,
	activeTabWidth: WIDTH,
	activeTabHeight: HEIGHT,
} = TabsIndicatorCssVariables;

/** The pre-hydration script, as minified JavaScript. */
// prettier-ignore
export const TABS_INDICATOR_PREHYDRATION_SCRIPT = `!function(){const t=document.currentScript.previousElementSibling;if(!t)return;const e=t.closest('[role="tablist"]');if(!e)return;const n=e.querySelector("[${ACTIVE}]");if(!n)return;const o=getComputedStyle(n);if("none"!==o.transform||"none"!==o.translate||"none"!==o.rotate||"none"!==o.scale)return;function r(t){let e=0,n=0,o=t;for(;null!=o;){e+=o.offsetLeft,n+=o.offsetTop;const t=o.offsetParent;null!=t&&(e+=t.clientLeft,n+=t.clientTop),o=t}return{left:e,top:n}}function i(){const{width:o,height:i}=function(t){const e=getComputedStyle(t);let n=parseFloat(e.width)||0,o=parseFloat(e.height)||0;return(Math.round(n)!==t.offsetWidth||Math.round(o)!==t.offsetHeight)&&(n=t.offsetWidth,o=t.offsetHeight),{width:n,height:o}}(n),l=function(t,e){const n=r(t),o=r(e);let i=n.left-o.left-e.clientLeft,l=n.top-o.top-e.clientTop,s=t.parentElement;for(;null!=s&&s!==e;)i-=s.scrollLeft,l-=s.scrollTop,s=s.parentElement;return{left:i,top:l}}(n,e),s=Math.min(l.left,e.scrollWidth-o),f=Math.min(l.top,e.scrollHeight-i),c=e.scrollWidth-s-o,u=e.scrollHeight-f-i;function h(e,n){t.style.setProperty(e,n+"px")}return h("${LEFT}",s),h("${RIGHT}",c),h("${TOP}",f),h("${BOTTOM}",u),h("${WIDTH}",o),h("${HEIGHT}",i),o>0&&i>0&&(t.removeAttribute("hidden"),!0)}if(i()||"undefined"==typeof ResizeObserver)return;let l,s;function f(){s.disconnect(),clearTimeout(l)}s=new ResizeObserver(()=>{t.isConnected&&t.hasAttribute("hidden")&&n.hasAttribute("${ACTIVE}")?i()&&f():f()}),s.observe(n),l=setTimeout(f,1e4)}();`;

const escapeAttribute = (value: string) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/** The `<script>` element carrying the pre-hydration script, with the CSP nonce when there is one. */
export function prehydrationScriptTag(nonce: string | undefined): string {
	const nonceAttribute = nonce === undefined ? "" : ` nonce="${escapeAttribute(nonce)}"`;
	return `<script${nonceAttribute}>${TABS_INDICATOR_PREHYDRATION_SCRIPT}</script>`;
}
