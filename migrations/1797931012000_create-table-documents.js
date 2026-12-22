exports.up = (pgm) => {
  pgm.createTable('documents', {
    id: 'id',
    user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    filename: { type: 'varchar(255)', notNull: true, unique: true },
    original_name: { type: 'varchar(255)', notNull: true },
    size: { type: 'integer', notNull: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
};

exports.down = (pgm) => pgm.dropTable('documents');
