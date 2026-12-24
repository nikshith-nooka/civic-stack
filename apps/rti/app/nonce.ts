import { createContext } from "react";

/**
 * This response's CSP nonce, provided on the server. Browsers hide a nonce
 * attribute from the DOM (it reads as ""), so the client renders "" to match
 * when it hydrates; the scripts are already in the page by then.
 */
export const Nonce = createContext<string | undefined>("");

/**
 * The app's stylesheet, inlined into each page on the server so the first
 * paint waits for no second request (Lighthouse "render-blocking"). Empty in
 * the browser: the <style> is already in the page.
 */
export const Css = createContext("");
