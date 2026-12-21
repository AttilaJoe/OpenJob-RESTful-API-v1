exports.up = (pgm) => {
  pgm.createTable('users', {
    id: 'id', name: { type: 'varchar(100)', notNull: true }, email: { type: 'varchar(150)', notNull: true, unique: true },
    password: { type: 'text', notNull: true }, role: { type: 'varchar(20)', notNull: true, default: 'jobseeker' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createTable('companies', {
    id: 'id', name: { type: 'varchar(150)', notNull: true, unique: true }, description: 'text', website: 'text', location: 'varchar(150)',
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createTable('categories', {
    id: 'id', name: { type: 'varchar(100)', notNull: true, unique: true },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createTable('jobs', {
    id: 'id', company_id: { type: 'integer', notNull: true, references: 'companies', onDelete: 'CASCADE' },
    category_id: { type: 'integer', notNull: true, references: 'categories', onDelete: 'RESTRICT' },
    title: { type: 'varchar(180)', notNull: true }, description: { type: 'text', notNull: true }, location: 'varchar(150)',
    employment_type: { type: 'varchar(50)' }, salary_min: 'integer', salary_max: 'integer', deadline: 'date',
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createTable('applications', {
    id: 'id', user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    job_id: { type: 'integer', notNull: true, references: 'jobs', onDelete: 'CASCADE' }, cover_letter: 'text',
    status: { type: 'varchar(30)', notNull: true, default: 'submitted' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('applications', 'applications_user_job_unique', { unique: ['user_id', 'job_id'] });
  pgm.createTable('bookmarks', {
    id: 'id', user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    job_id: { type: 'integer', notNull: true, references: 'jobs', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.addConstraint('bookmarks', 'bookmarks_user_job_unique', { unique: ['user_id', 'job_id'] });
  pgm.createTable('refresh_tokens', {
    id: 'id', token: { type: 'text', notNull: true, unique: true }, user_id: { type: 'integer', notNull: true, references: 'users', onDelete: 'CASCADE' },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createIndex('jobs', ['title']);
  pgm.createIndex('jobs', ['company_id']);
  pgm.createIndex('jobs', ['category_id']);
};
exports.down = (pgm) => {
  pgm.dropTable('refresh_tokens'); pgm.dropTable('bookmarks'); pgm.dropTable('applications');
  pgm.dropTable('jobs'); pgm.dropTable('categories'); pgm.dropTable('companies'); pgm.dropTable('users');
};