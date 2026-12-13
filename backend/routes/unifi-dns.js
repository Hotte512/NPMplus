import express from "express";
import internalUnifiDns from "../internal/unifi-dns.js";
import internalUnifiDnsConfig from "../internal/unifi-dns-config.js";
import jwtdecode from "../lib/express/jwt-decode.js";
import validate from "../lib/express/validate.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

/**
 * GET /api/unifi-dns/config
 *
 * Connection to the UniFi gateway, the api key is never returned
 *
 * PUT /api/unifi-dns/config
 *
 * Save the connection and sync all proxy hosts, an empty api key keeps the stored one
 */
router
	.route("/config")
	.get(jwtdecode, validate, async (_, res) => {
		res.status(200).send(await internalUnifiDnsConfig.get(res.locals.access));
	})
	.put(jwtdecode, validate, async (_, res) => {
		res.status(200).send(await internalUnifiDnsConfig.update(res.locals.access, res.locals.body));
	});

/**
 * GET /api/unifi-dns/status
 *
 * Own local dns records and the last sync result of the visible proxy hosts
 */
router.route("/status").get(jwtdecode, validate, async (_, res) => {
	res.status(200).send(await internalUnifiDns.getStatus(res.locals.access));
});

/**
 * POST /api/unifi-dns/sync
 *
 * Sync the records of all proxy hosts now
 */
router.route("/sync").post(jwtdecode, validate, async (_, res) => {
	res.locals.access.canAdmin();
	const errors = await internalUnifiDns.syncAll();
	res.status(200).send({ errors });
});

export default router;
