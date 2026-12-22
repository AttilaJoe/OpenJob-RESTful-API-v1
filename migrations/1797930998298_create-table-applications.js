exports.up = (pgm) => {
  pgm.createTable('applications', {
    id: 'id',
    user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    job_id: { type: 'integer', notNull: true, references: 'jobs', onDelete: 'CASCADE' },
    cover_letter: 'text',
    status: { type: 'varchar(30)', notNull: true, default: 'submitted' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') },
  });
  pgm.addConstraint('applications', 'applications_user_job_unique', {
    unique: ['user_id', 'job_id'],
  });
};

exports.down = (pgm) => pgm.dropTable('applications');
