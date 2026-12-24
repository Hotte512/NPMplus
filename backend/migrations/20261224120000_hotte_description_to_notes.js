import { migrate as logger } from "../logger.js";

const migrateName = "hotte_description_to_notes";

/**
 * Moves the Hotte description of proxy hosts and access lists into the upstream notes field
 * (description first, existing notes below) and drops the description column.
 *
 * @see https://knexjs.org/guide/migrations.html#migration-api
 *
 * @param   {Object} knex
 * @returns {Promise}
 */
const up = async (knex) => {
	logger.info(`[${migrateName}] Migrating Up...`);

	for (const tableName of ["proxy_host", "access_list"]) {
		if (!(await knex.schema.hasColumn(tableName, "npmplus_description"))) continue;

		const rows = await knex(tableName)
			.select("id", "npmplus_description", "npmplus_notes")
			.whereNot("npmplus_description", "");
		for (const row of rows) {
			const description = row.npmplus_description.trim();
			const notes = (row.npmplus_notes ?? "").trim();
			const merged = !notes || notes === description ? description : `${description}\n\n${notes}`;
			await knex(tableName)
				.where("id", row.id)
				.update({ npmplus_notes: merged.slice(0, 10000) });
		}

		await knex.schema.alterTable(tableName, (table) => {
			table.dropColumn("npmplus_description");
		});

		logger.info(`[${migrateName}] ${tableName} Table altered, ${rows.length} description(s) moved`);
	}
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
