import express from "express";
import internalHotteDnsRules from "../internal/hotte-dns-rules.js";
import jwtdecode from "../lib/express/jwt-decode.js";
import validate from "../lib/express/validate.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

/**
 * GET /api/access-list-domains
 *
 * Hotte: current addresses of the domain names (e.g. DynDNS) used in access list rules
 */
router.route("/").get(jwtdecode, validate, async (_, res) => {
	res.status(200).send(await internalHotteDnsRules.getStatus(res.locals.access));
});

export default router;
