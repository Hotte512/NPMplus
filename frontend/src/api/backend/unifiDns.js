import * as api from "./base";

export async function getUnifiDnsStatus() {
	return await api.get({ url: "/unifi-dns/status" });
}

export async function syncUnifiDns() {
	return await api.post({ url: "/unifi-dns/sync" });
}

export async function getUnifiDnsConfig() {
	return await api.get({ url: "/unifi-dns/config" });
}

export async function updateUnifiDnsConfig(data) {
	return await api.put({ url: "/unifi-dns/config", data });
}
