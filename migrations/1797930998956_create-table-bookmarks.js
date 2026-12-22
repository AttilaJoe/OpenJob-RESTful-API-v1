exports.up = (pgm) => {
  pgm.createTable('bookmarks', {
    id: 'id',
    user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    job_id: { type: 'integer', notNull: true, references: 'jobs', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
  pgm.addConstraint('bookmarks', 'bookmarks_user_job_unique', {
    unique: ['user_id', 'job_id'],
  });
};

exports.down = (pgm) => pgm.dropTable('bookmarks');
