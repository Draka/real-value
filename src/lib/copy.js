// Copies text to the clipboard. navigator.clipboard needs https; on plain http (the local network) a hidden
// textarea and execCommand('copy') do it instead.

/** @param {string} text @returns {Promise<boolean>} */
export async function copyText(text) {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		const area = document.createElement('textarea');
		area.value = text;
		area.style.position = 'fixed';
		area.style.opacity = '0';
		document.body.append(area);
		area.select();
		const ok = document.execCommand('copy');
		area.remove();
		return ok;
	}
}
