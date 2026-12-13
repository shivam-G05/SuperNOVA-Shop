const express = require("express");
const multer = require("multer");
const createAuthMiddleware = require("../middleware/auth.middleware");
const { createProductValidators } = require("../validators/product.validators");
const productController = require("../controller/product.controller");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });


//POST-api/products
router.post(
  "/",
  createAuthMiddleware([  "seller" ]),
  upload.array("images", 4), 
  createProductValidators,     
  productController.createProduct
);
//GET-api/products
router.get("/", productController.getProducts);


//GET-api/products/seller
router.get("/seller",createAuthMiddleware([ "seller" ]), productController.getProductsBySeller);


//GET-api/products/search?q=...  (must be declared before '/:id')
router.get('/search',productController.searchProducts);

//GET-api/products/:id


router.get('/:id',productController.getProductById);

//PATCH-/api/products/:id
router.patch('/:id',createAuthMiddleware(["seller"]),productController.updateProduct);

//DELETE-/api/products/:id
router.delete('/:id',createAuthMiddleware(["seller"]),productController.deleteProduct)

//POST-reviews
router.post('/:id/reviews',createAuthMiddleware(["user","seller"]),productController.addReview);
router.get('/:id/reviews',productController.getReviewsForProduct);
module.exports = router;
