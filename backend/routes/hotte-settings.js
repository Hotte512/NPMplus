import express from "express";
import internalHotteUsagePing from "../internal/hotte-usage-ping.js";
import jwtdecode from "../lib/express/jwt-decode.js";
import validate from "../lib/express/validate.js";

const router = express.Router({
	caseSensitive: true,
	strict: true,
	mergeParams: true,
});

/**
 * GET /api/hotte-settings
 * PUT /api/hotte-settings
 *
 * Hotte settings (anonymous usage ping), admins only
 */
router
	.route("/")
	.get(jwtdecode, validate, async (_, res) => {
		res.status(200).send(await internalHotteUsagePing.get(res.locals.access));
	})
	.put(jwtdecode, validate, async (_, res) => {
		res.status(200).send(await internalHotteUsagePing.update(res.locals.access, res.locals.body));
	});

export default router;
