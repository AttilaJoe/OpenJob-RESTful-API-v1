exports.up = (pgm) => {
  pgm.createTable('jobs', {
    id: 'id',
    company_id: { type: 'integer', notNull: true, references: 'companies', onDelete: 'CASCADE' },
    category_id: { type: 'integer', notNull: true, references: 'categories', onDelete: 'RESTRICT' },
    title: { type: 'varchar(180)', notNull: true },
    description: { type: 'text', notNull: true },
    location: 'varchar(150)',
    employment_type: { type: 'varchar(50)' },
    salary_min: 'integer',
    salary_max: 'integer',
    deadline: 'date',
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('current_timestamp') }
  });
  pgm.createIndex('jobs', ['title']);
  pgm.createIndex('jobs', ['company_id']);
  pgm.createIndex('jobs', ['category_id']);
};
exports.down = (pgm) => pgm.dropTable('jobs');