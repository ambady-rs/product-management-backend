const Wishlist = require('../models/Wishlist');
const { createError } = require('../middlewares/errorHandler');

/**
 * GET /api/wishlist
 * Returns the logged-in user's wishlist with populated product details.
 */
const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
      path: 'products',
      populate: { path: 'subCategory', select: 'name' },
    });

    res.json(wishlist ? wishlist.products : []);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/wishlist/:productId
 * Toggles a product in/out of the user's wishlist.
 * Returns { added: true/false }
 */
const toggleWishlist = async (req, res, next) => {
  try {
    const { productId } = req.params;

    let wishlist = await Wishlist.findOne({ user: req.user._id });

    if (!wishlist) {
      // First time — create wishlist and add product
      wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
      return res.json({ added: true });
    }

    const alreadyAdded = wishlist.products.some((id) => id.toString() === productId);

    if (alreadyAdded) {
      // Remove from wishlist
      wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
      await wishlist.save();
      return res.json({ added: false });
    } else {
      // Add to wishlist
      wishlist.products.push(productId);
      await wishlist.save();
      return res.json({ added: true });
    }
  } catch (err) {
    next(err);
  }
};

module.exports = { getWishlist, toggleWishlist };
