const Joi = require('joi');
const Category = require('../models/Category');
const { createError } = require('../middlewares/errorHandler');

const categorySchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
});

/**
 * GET /api/categories
 * Returns all categories.
 */
const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });
    res.json(categories);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/categories
 * Creates a new category.
 */
const createCategory = async (req, res, next) => {
  try {
    const { error, value } = categorySchema.validate(req.body);
    if (error) return next(createError(error.details[0].message, 400));

    const exists = await Category.findOne({ name: new RegExp(`^${value.name}$`, 'i') });
    if (exists) return next(createError('Category already exists', 409));

    const category = await Category.create(value);
    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
};

module.exports = { getCategories, createCategory };
