module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true, convert: true });
  if (error) return next(Object.assign(new Error(error.details.map(d => d.message).join(', ')), { statusCode: 400 }));
  req[source] = value;
  next();
};