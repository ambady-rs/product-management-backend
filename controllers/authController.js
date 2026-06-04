const jwt = require('jsonwebtoken');
const Joi = require('joi');
const User = require('../models/User');
const { createError } = require('../middlewares/errorHandler');

const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const signupSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const signup = async (req, res, next) => {
  try {
    const { error, value } = signupSchema.validate(req.body);
    if (error) return next(createError(error.details[0].message, 400));

    const existingUser = await User.findOne({ email: value.email });
    if (existingUser) return next(createError('Email already registered', 409));

    const user = await User.create(value);
    const token = generateToken(user._id);

    res.status(201).json({
      token,
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { error, value } = loginSchema.validate(req.body);
    if (error) return next(createError(error.details[0].message, 400));

    const user = await User.findOne({ email: value.email });
    if (!user) return next(createError('Invalid email or password', 401));

    const isMatch = await user.comparePassword(value.password);
    if (!isMatch) return next(createError('Invalid email or password', 401));

    const token = generateToken(user._id);

    res.json({
      token,
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { signup, login };