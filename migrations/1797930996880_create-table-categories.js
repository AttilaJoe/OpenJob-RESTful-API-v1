exports.up = (pgm) => {
  pgm.createTable('categories', {
    id: 'id',
    name: { type: 'varchar(100)', notNull: true, unique: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
};

exports.down = (pgm) => pgm.dropTable('categories');
