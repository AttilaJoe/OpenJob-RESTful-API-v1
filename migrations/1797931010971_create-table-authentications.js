exports.up = (pgm) => {
  pgm.createTable('refresh_tokens', {
    id: 'id',
    token: { type: 'text', notNull: true, unique: true },
    user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
};

exports.down = (pgm) => pgm.dropTable('refresh_tokens');
