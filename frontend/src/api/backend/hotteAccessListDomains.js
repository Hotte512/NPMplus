import * as api from "./base";

// Hotte: current addresses of the domain names used in access list rules
export async function getAccessListDomains() {
	return await api.get({ url: "/access-list-domains" });
}
