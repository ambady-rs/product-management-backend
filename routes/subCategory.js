const express = require('express');
const { getSubCategories, createSubCategory } = require('../controllers/subCategoryController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', getSubCategories);
router.post('/', protect, createSubCategory);

module.exports = router;
