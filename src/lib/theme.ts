export type ThemePref = "system" | "light" | "dark";

export const THEME_KEY = "theme";

export type FontPref = "small" | "medium" | "large";
export const FONT_KEY = "fontSize";
const DARK_COLOR = "#0e1f19";
const LIGHT_COLOR = "#eef6f0";

/**
 * Inline <head> script (runs before first paint, so there is no flash). It is the single implementation of theming:
 * `data-theme` on <html> is always the *resolved* theme ("dark" | "light"), "system" follows the OS live,
 * and window.__setTheme(pref) is what the settings screen calls.
 */
export const THEME_INIT_SCRIPT = `(function(){
var KEY=${JSON.stringify(THEME_KEY)},DARK=${JSON.stringify(DARK_COLOR)},LIGHT=${JSON.stringify(LIGHT_COLOR)};
var mq=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)');
function pref(){try{var t=localStorage.getItem(KEY);return t==='dark'||t==='light'?t:'system'}catch(e){return 'system'}}
function apply(){
var p=pref(),dark=p==='dark'||(p==='system'&&(!mq||mq.matches)),r=dark?'dark':'light';
document.documentElement.setAttribute('data-theme',r);
var metas=document.querySelectorAll('meta[name="theme-color"]');
for(var i=0;i<metas.length;i++){metas[i].setAttribute('content',dark?DARK:LIGHT)}
}
window.__setTheme=function(p){try{localStorage.setItem(KEY,p)}catch(e){}apply()};
function font(){var f;try{f=localStorage.getItem(${JSON.stringify(FONT_KEY)})}catch(e){}
if(f==='small'||f==='large')document.documentElement.setAttribute('data-font',f);else document.documentElement.removeAttribute('data-font')}
window.__setFont=function(f){try{if(f==='medium')localStorage.removeItem(${JSON.stringify(FONT_KEY)});else localStorage.setItem(${JSON.stringify(FONT_KEY)},f)}catch(e){}font()};
font();
if(mq&&mq.addEventListener)mq.addEventListener('change',apply);
apply();
})();`;

declare global {
  interface Window {
    __setTheme?: (pref: ThemePref) => void;
    __setFont?: (pref: FontPref) => void;
  }
}

export function getThemePref(): ThemePref {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "dark" || t === "light" ? t : "system";
  } catch {
    return "system";
  }
}

export function setThemePref(pref: ThemePref): void {
  window.__setTheme?.(pref);
}

/** Text size: `data-font` on <html> scales the root font size, and every rem-based size with it. */
export function getFontPref(): FontPref {
  try {
    const f = localStorage.getItem(FONT_KEY);
    return f === "small" || f === "large" ? f : "medium";
  } catch {
    return "medium";
  }
}

export function setFontPref(pref: FontPref): void {
  window.__setFont?.(pref);
}
