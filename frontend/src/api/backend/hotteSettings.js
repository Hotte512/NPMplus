import * as api from "./base";

// Hotte settings (anonymous usage ping)
export async function getHotteSettings() {
	return await api.get({ url: "/hotte-settings" });
}

export async function updateHotteSettings(data) {
	return await api.put({ url: "/hotte-settings", data });
}
