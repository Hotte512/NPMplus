import { migrate as logger } from "../logger.js";

const migrateName = "hotte_geo_bypass";

/**
 * npmplus_geo_bypass: addresses of the access list's allow rules skip the country check.
 * Off for existing lists, so nothing is loosened by the update; new lists get it switched on by the UI.
 *
 * @see https://knexjs.org/guide/migrations.html#migration-api
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);

	await knex.schema.alterTable("access_list", (table) => {
		table.boolean("npmplus_geo_bypass").notNull().defaultTo(false);
	});

	logger.info(`[${migrateName}] access_list Table altered`);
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
