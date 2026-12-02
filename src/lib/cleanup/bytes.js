// Transactions travel as base64 between the server and the page, and as bytes between the page and the wallet

/** @param {string} base64 @returns {Uint8Array} */
export function fromBase64(base64) {
	const text = atob(base64);
	const bytes = new Uint8Array(text.length);
	for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
	return bytes;
}

/** @param {Uint8Array} bytes @returns {string} */
export function toBase64(bytes) {
	let text = '';
	for (const b of bytes) text += String.fromCharCode(b);
	return btoa(text);
}

/** Whether the wallet said no (closed the prompt, rejected) rather than something breaking
 * @param {unknown} e */
export const isRejection = (e) => /reject|denied|cancel|declined|closed/i.test(e instanceof Error ? e.message : String(e));
