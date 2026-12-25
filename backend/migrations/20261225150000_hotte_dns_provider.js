import { migrate as logger } from "../logger.js";

const migrateName = "hotte_dns_provider";
const TABLE = "npmplus_unifi_dns_config";

/**
 * Local DNS records also on Pi-hole and AdGuard Home: which server, and a username for AdGuard Home
 *
 * @see https://knexjs.org/guide/migrations.html#migration-api
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);
	if (!(await knex.schema.hasColumn(TABLE, "provider"))) {
		await knex.schema.alterTable(TABLE, (table) => {
			table.string("provider", 16).notNull().defaultTo("unifi");
			table.string("username", 64).notNull().defaultTo("");
		});
		logger.info(`[${migrateName}] ${TABLE} Table altered`);
	}
};

/**
 * Undo Migrate
 *
 * @param   {Object} _knex
 * @returns {Promise}
 */
const down = async (_knex) => {
	logger.warn(`[${migrateName}] You can't migrate down this one.`);
};

export { down, up };
