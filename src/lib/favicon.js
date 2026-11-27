// The tab icon: four days, the last one today, in the accent.
/** @param {string} today the colour for today's dot */
export const faviconSvg = (today) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#0f0f10"/><g fill="#4a4a52"><circle cx="10.5" cy="10.5" r="4.5"/><circle cx="21.5" cy="10.5" r="4.5"/><circle cx="10.5" cy="21.5" r="4.5"/></g><circle cx="21.5" cy="21.5" r="4.5" fill="${today}"/></svg>`;

export const favicon = (today) => `data:image/svg+xml,${encodeURIComponent(faviconSvg(today))}`;
