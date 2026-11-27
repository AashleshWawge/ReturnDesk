/**
 * Initial schema for ReturnDesk:
 * - return_requests
 * - request_notes
 * - Partial unique index for Rule 3 (one live request per order + item)
 * - Sanity check constraints & query indexes
 */
exports.up = async function up(knex) {
  await knex.schema.createTable('return_requests', (table) => {
    table.increments('id').primary();
    table.string('reference', 20).unique();
    table.string('customer_name', 120).notNullable();
    table.string('customer_contact', 160).notNullable();
    table.string('order_number', 64).notNullable();
    table.string('item_name', 160).notNullable();
    table.integer('quantity').notNullable();
    table.string('reason', 40).notNullable();
    table.string('status', 30).notNullable().defaultTo('Open');
    table.string('resolution', 30).nullable();
    table.decimal('refund_amount', 10, 2).nullable();
    table.timestamp('deleted_at', { useTz: true }).nullable();
    table.timestamps(true, true);
  });

  await knex.schema.createTable('request_notes', (table) => {
    table.increments('id').primary();
    table
      .integer('request_id')
      .notNullable()
      .references('id')
      .inTable('return_requests')
      .onDelete('RESTRICT');
    table.string('author', 100).notNullable().defaultTo('Support Agent');
    table.text('body').notNullable();
    table.timestamp('created_at', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });

  // Rule 3: Only one live (non-closed, non-removed) request per order + item
  await knex.raw(`
    CREATE UNIQUE INDEX uq_live_request_per_item
    ON return_requests (LOWER(TRIM(order_number)), LOWER(TRIM(item_name)))
    WHERE status NOT IN ('Rejected', 'Completed') AND deleted_at IS NULL;
  `);

  // Basic data integrity checks
  await knex.raw(`
    ALTER TABLE return_requests
      ADD CONSTRAINT chk_qty_positive CHECK (quantity > 0),
      ADD CONSTRAINT chk_refund_positive CHECK (refund_amount IS NULL OR refund_amount > 0);
  `);

  // Indexes for desk listing & notes timeline
  await knex.raw(`
    CREATE INDEX idx_requests_active_created
      ON return_requests (created_at DESC)
      WHERE deleted_at IS NULL;
    CREATE INDEX idx_notes_request_created
      ON request_notes (request_id, created_at ASC);
  `);
};

exports.down = async function down(knex) {
  await knex.schema.dropTableIfExists('request_notes');
  await knex.schema.dropTableIfExists('return_requests');
};
