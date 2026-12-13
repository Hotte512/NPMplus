import { migrate as logger } from "../logger.js";

const migrateName = "unifi_dns_config";
const TABLE = "npmplus_unifi_dns_config";

/**
 * Moves the UniFi DNS config out of the setting table into its own table,
 * before the next migration drops the meta values of all settings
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
			table.boolean("enabled").notNull().defaultTo(false);
			table.string("url", 255).notNull().defaultTo("");
			table.string("api_key", 255).notNull().defaultTo("");
			table.string("site_id", 64).notNull().defaultTo("");
			table.string("default_target", 255).notNull().defaultTo("");
			table.boolean("verify_tls").notNull().defaultTo(false);
			table.string("tls_fingerprint", 95).notNull().defaultTo("");
			table.integer("ttl").notNull().unsigned().defaultTo(0);
		});
		logger.info(`[${migrateName}] ${TABLE} Table created`);
	}

	const row = await knex("setting").where({ id: "unifi-dns" }).first();
	if (!(await knex(TABLE).where({ id: 1 }).first())) {
		const meta = (typeof row?.meta === "string" ? JSON.parse(row.meta) : row?.meta) ?? {};
		const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : "");
		const ttl = Number.parseInt(meta.ttl, 10);
		await knex(TABLE).insert({
			id: 1,
			enabled: row?.value === "enabled",
			url: text(meta.url, 255),
			api_key: text(meta.api_key, 255),
			site_id: text(meta.site_id, 64),
			default_target: text(meta.default_target, 255),
			verify_tls: meta.verify_tls === true,
			tls_fingerprint: text(meta.tls_fingerprint, 95),
			ttl: Number.isInteger(ttl) && ttl >= 0 && ttl <= 86400 ? ttl : 0,
		});
		logger.info(`[${migrateName}] UniFi DNS config ${row ? "moved" : "created"}`);
	}
	if (row) {
		await knex("setting").where({ id: "unifi-dns" }).delete();
		logger.info(`[${migrateName}] unifi-dns setting removed`);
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
