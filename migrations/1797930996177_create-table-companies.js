exports.up = (pgm) => {
  pgm.createTable('companies', {
    id: 'id',
    name: { type: 'varchar(150)', notNull: true, unique: true },
    description: 'text',
    website: 'text',
    location: 'varchar(150)',
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
};

exports.down = (pgm) => pgm.dropTable('companies');
