const Joi = require('joi');
const Product = require('../models/Product');
const { createError } = require('../middlewares/errorHandler');

const variantSchema = Joi.object({
  ram: Joi.string().required(),
  price: Joi.number().min(0).required(),
  qty: Joi.number().integer().min(0).required(),
});

const productSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().allow('').optional(),
  subCategory: Joi.string().required(),
  variants: Joi.array().items(variantSchema).min(1).required(),
});

const getProducts = async (req, res, next) => {
  try {
    const { search, subCategory, page = 1, limit = 8 } = req.query;
    const filter = {};

    if (search && search.trim()) filter.name = { $regex: search.trim(), $options: 'i' };
    if (subCategory) filter.subCategory = subCategory;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.max(1, parseInt(limit));

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate({ path: 'subCategory', populate: { path: 'category', select: 'name' } })
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate({ path: 'subCategory', populate: { path: 'category', select: 'name' } })
      .populate('createdBy', 'name email');

    if (!product) return next(createError('Product not found', 404));
    res.json(product);
  } catch (err) {
    next(err);
  }
};

const createProduct = async (req, res, next) => {
  try {
    let parsedVariants;
    try {
      parsedVariants = typeof req.body.variants === 'string'
        ? JSON.parse(req.body.variants)
        : req.body.variants;
    } catch {
      return next(createError('Invalid variants format', 400));
    }

    const { error, value } = productSchema.validate({ ...req.body, variants: parsedVariants });
    if (error) return next(createError(error.details[0].message, 400));

    const images = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    const product = await Product.create({ ...value, images, createdBy: req.user._id });
    await product.populate([
      { path: 'subCategory', populate: { path: 'category', select: 'name' } },
      { path: 'createdBy', select: 'name email' },
    ]);

    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(createError('Product not found', 404));

    if (product.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
  return next(createError('Not authorized to edit this product', 403));
    }

    if (req.body.variants && typeof req.body.variants === 'string') {
      try { req.body.variants = JSON.parse(req.body.variants); }
      catch { return next(createError('Invalid variants format', 400)); }
    }

    const allowedFields = ['name', 'description', 'subCategory', 'variants'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) product[field] = req.body[field];
    });

    if (req.files?.length > 0) {
      product.images = [...product.images, ...req.files.map((f) => `/uploads/${f.filename}`)];
    }

    await product.save();
    await product.populate([
      { path: 'subCategory', populate: { path: 'category', select: 'name' } },
      { path: 'createdBy', select: 'name email' },
    ]);

    res.json(product);
  } catch (err) {
    next(err);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return next(createError('Product not found', 404));

    if (product.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
  return next(createError('Not authorized to delete this product', 403));
    }

    await product.deleteOne();
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };