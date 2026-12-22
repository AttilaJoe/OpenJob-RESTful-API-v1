exports.up = (pgm) => {
  pgm.addColumn('companies', {
    user_id: {
      type: 'integer',
      references: 'users',
      onDelete: 'SET NULL',
    },
  });
  pgm.createIndex('companies', ['user_id']);
};

exports.down = (pgm) => {
  pgm.dropIndex('companies', ['user_id']);
  pgm.dropColumn('companies', 'user_id');
};
