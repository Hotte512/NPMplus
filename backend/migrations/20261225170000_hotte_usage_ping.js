import { migrate as logger } from "../logger.js";

const migrateName = "hotte_usage_ping";
const TABLE = "npmplus_hotte_settings";

/**
 * Hotte settings, starting with the anonymous usage ping (on by default, documented in the README)
 *
 * @see https://knexjs.org/guide/migrations.html#migration-api
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);
	if (!(await knex.schema.hasTable(TABLE))) {
		await knex.schema.createTable(TABLE, (table) => {
			table.integer("id").notNull().unsigned().primary();
			table.boolean("usage_ping").notNull().defaultTo(true);
		});
		logger.info(`[${migrateName}] ${TABLE} Table created`);
	}
	if (!(await knex(TABLE).where({ id: 1 }).first())) await knex(TABLE).insert({ id: 1, usage_ping: true });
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
