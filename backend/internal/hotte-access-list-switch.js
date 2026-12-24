// Access lists that are switched off (globally, npmplus_enabled = false) or suspended for a single
// proxy host (npmplus_access_list_suspended) are left out when the nginx config and htpasswd files
// are generated. The assignment itself stays, so switching them back on restores the old state.

const parseIds = (value) => {
	let ids = value;
	if (typeof ids === "string") {
		try {
			ids = JSON.parse(ids);
		} catch {
			return [];
		}
	}
	return Array.isArray(ids) ? ids.filter(Number.isInteger) : [];
};

/**
 * @param   {Array}  accessLists  the access lists of a host or location
 * @param   {Array}  [suspended]  ids suspended for this host
 * @returns {Array}
 */
const activeAccessLists = (accessLists, suspended = []) => {
	const skip = new Set(parseIds(suspended));
	return (accessLists ?? []).filter((list) => list.npmplus_enabled !== false && !skip.has(list.id));
};

export { activeAccessLists, parseIds };
