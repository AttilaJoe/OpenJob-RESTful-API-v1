const Joi = require('joi');

const id = Joi.number().integer().positive().required();

exports.register = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().max(150).required(),
  password: Joi.string().min(8).required(),
  role: Joi.string().valid('user', 'company', 'jobseeker', 'admin').optional(),
});
exports.userUpdate = Joi.object({
  name: Joi.string().min(2).max(100),
  email: Joi.string().email().max(150),
  password: Joi.string().min(8),
}).min(1);
exports.login = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});
exports.id = Joi.object({ id });
exports.company = Joi.object({
  name: Joi.string().min(2).max(150).required(),
  description: Joi.string().min(1).required(),
  location: Joi.string().min(1).max(150).required(),
  website: Joi.string().uri().allow('', null),
});
exports.category = Joi.object({ name: Joi.string().min(2).max(100).required() });
exports.job = Joi.object({
  company_id: id,
  category_id: id,
  title: Joi.string().min(3).max(180).required(),
  description: Joi.string().min(1).required(),
  job_type: Joi.string().allow('', null),
  employment_type: Joi.string().allow('', null),
  experience_level: Joi.string().allow('', null),
  location_type: Joi.string().allow('', null),
  location_city: Joi.string().allow('', null),
  location: Joi.string().allow('', null),
  is_salary_visible: Joi.boolean(),
  status: Joi.string().allow('', null),
  salary_min: Joi.number().integer().min(0).allow(null),
  salary_max: Joi.number().integer().min(0).allow(null),
  deadline: Joi.date().iso().allow(null),
}).custom((value, helpers) => {
  if (value.salary_min != null && value.salary_max != null && value.salary_min > value.salary_max) {
    return helpers.error('any.invalid');
  }
  return value;
});
exports.application = Joi.object({
  user_id: id.optional(),
  job_id: id,
  cover_letter: Joi.string().allow('', null),
  status: Joi.string().valid('pending', 'submitted', 'reviewing', 'accepted', 'rejected').optional(),
});
exports.applicationStatus = Joi.object({
  status: Joi.string().valid('pending', 'submitted', 'reviewing', 'accepted', 'rejected').required(),
});
exports.refresh = Joi.object({ refreshToken: Joi.string().required() });
