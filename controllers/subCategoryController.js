const Joi = require('joi');
const SubCategory = require('../models/SubCategory');
const Category = require('../models/Category');
const { createError } = require('../middlewares/errorHandler');

const subCategorySchema = Joi.object({
  name: Joi.string().min(2).max(60).required(),
  category: Joi.string().required(),
});

/**
 * GET /api/subcategories
 * Optionally filter by ?category=<categoryId>
 */
const getSubCategories = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;

    const subCategories = await SubCategory.find(filter)
      .populate('category', 'name')
      .sort({ name: 1 });

    res.json(subCategories);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/subcategories
 */
const createSubCategory = async (req, res, next) => {
  try {
    const { error, value } = subCategorySchema.validate(req.body);
    if (error) return next(createError(error.details[0].message, 400));

    const categoryExists = await Category.findById(value.category);
    if (!categoryExists) return next(createError('Parent category not found', 404));

    const subCategory = await SubCategory.create(value);
    await subCategory.populate('category', 'name');

    res.status(201).json(subCategory);
  } catch (err) {
    next(err);
  }
};

module.exports = { getSubCategories, createSubCategory };
