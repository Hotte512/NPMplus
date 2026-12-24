import { migrate as logger } from "../logger.js";

const migrateName = "hotte_access_list_switch";

/**
 * Access lists can be switched off globally (npmplus_enabled) and suspended for a single proxy host
 * (npmplus_access_list_suspended: ids of the host's access lists that are not applied for now)
 *
 * @see https://knexjs.org/guide/migrations.html#migration-api
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);

	await knex.schema.alterTable("access_list", (table) => {
		table.boolean("npmplus_enabled").notNull().defaultTo(true);
	});
	await knex.schema.alterTable("proxy_host", (table) => {
		table.json("npmplus_access_list_suspended").notNull().defaultTo([]);
	});

	logger.info(`[${migrateName}] access_list and proxy_host Tables altered`);
};

/**
 * Undo Migrate
 *
 * @param   {Object} _knex
 * @returns {Promise}
 */
const down = (_knex) => {
	throw new Error(`[${migrateName}] You can't migrate down this one.`);
};

export { down, up };
