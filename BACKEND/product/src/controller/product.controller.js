const productModel = require('../models/product.model');

const { uploadImage } = require('../services/imagekit.service');
const { publishToQueue } = require('../broker/broker');
const mongoose = require('mongoose');

async function createProduct(req, res) {
    try {
        const { title, description, priceAmount, priceCurrency = 'INR', stock = 0, category } = req.body;
        const seller = req.user.id;

        if (req.files && req.files.length > 4) {
            return res.status(400).json({
                message: "You can upload a maximum of 4 images only"
            });
        }

        const price = {
            amount: Number(priceAmount),
            currency: priceCurrency,
        };

        const images = await Promise.all((req.files || []).map(file => uploadImage({ buffer: file.buffer })));

        const product = await productModel.create({
            title,
            description,
            price,
            seller,
            images,
            stock: Number(stock) || 0,
            category
        });

        await publishToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_CREATED", product);
        await publishToQueue("PRODUCT_NOTIFICATION.PRODUCT_CREATED", {
            email: req.user.email,
            productId: product._id,
            sellerId: seller,
            productName: product.title,
            
        });

        return res.status(201).json({
            message: 'Product created',
            data: product,
        });
    } catch (err) {
        console.error('Create product error', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function getProducts(req, res) {
    try {
        const { q, maxprice, minprice, skip = 0, limit = 20 } = req.query;
        const filter = {};
        if (q) {
            filter.$text = { $search: q };
        }
        if (minprice) {
            filter['price.amount'] = { ...filter['price.amount'], $gte: Number(minprice) };
        }

        if (maxprice) {
            filter['price.amount'] = { ...filter['price.amount'], $lte: Number(maxprice) };
        }
        const products = await productModel.find(filter).skip(Number(skip)).limit(Math.min(Number(limit), 20));
        return res.status(200).json({ data: products });

    } catch (err) {
        console.error('Get products error', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function getProductById(req, res) {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid product id' });
    }
    const product = await productModel.findById(id);

    if (!product) {
        return res.status(404).json({ message: "Product Not Found" });
    }

    return res.status(200).json({ data: product });
}

async function updateProduct(req, res) {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid product id' });
    }

    const product = await productModel.findOne({
        _id: id,
    });

    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }

    if (product.seller.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden: You can only update your own products' });
    }

    const allowedUpdates = ['title', 'description', 'price', 'stock'];
    for (const key of Object.keys(req.body)) {
        if (allowedUpdates.includes(key)) {
            if (key === 'price' && typeof req.body.price === 'object') {
                if (req.body.price.amount !== undefined) {
                    product.price.amount = Number(req.body.price.amount);
                }
                if (req.body.price.currency !== undefined) {
                    product.price.currency = req.body.price.currency;
                }
            } else if (key === 'stock') {
                product.stock = Number(req.body.stock);
            } else {
                product[key] = req.body[key];
            }
        }
    }
    await product.save();
    return res.status(200).json({ message: 'Product updated', product });
}

async function deleteProduct(req, res) {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ message: 'Invalid product id' });
    }

    const product = await productModel.findOne({
        _id: id,
    });

    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }
    if (product.seller.toString() !== req.user.id) {
        return res.status(403).json({ message: 'Forbidden: You can only delete your own products' });
    }
    await publishToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_DELETED", product);

    await productModel.findOneAndDelete({ _id: id });
    return res.status(200).json({ message: 'Product deleted' });
}

async function getProductsBySeller(req, res) {
    const seller = req.user;

    const { skip = 0, limit = 20 } = req.query;

    const products = await productModel.find({ seller: seller.id }).skip(Number(skip)).limit(Math.min(Number(limit), 20));

    return res.status(200).json({ data: products });
}
async function addReview(req, res) {
    try{
        const { id } = req.params;
    const { rating, comment } = req.body;
    const userId = req.user.id;
    if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid product id' });
        } 
    const product=await productModel.findById(id);
    if(!product){
        return res.status(404).json({message:"Product not found"});
    }
    if (rating < 1 || rating > 5) {
            return res.status(400).json({ message: "Rating must be between 1 and 5" });
        }
    const existingReviewIndex=product.reviews.findIndex(review=>review.user.toString()===userId);
    if(existingReviewIndex!==-1){
        product.reviews[existingReviewIndex].rating=rating;
        product.reviews[existingReviewIndex].comment=comment;
    }
    else{
        product.reviews.push({
            user:userId,
            rating,
            comment
        });
    }
    await product.save();
    return res.status(200).json({message:"Review added/updated", review: {user:userId, rating, comment} });

    }catch(err){
        console.error('Error in adding review', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function getReviewsForProduct(req,res){
    const {id}=req.params;
    const product=await productModel.findById(id);
    if(!product){
        return res.status(404).json({message:"Product Not Found"});
    }
    return res.status(200).json({data:product.reviews});

}
const searchProducts = async (req, res) => {
  try {
    const { q } = req.query; // ?q=shoes

    if (!q) {
      return res.status(400).json({ message: "Search query required" });
    }

    const products = await productModel.find(
      { $text: { $search: q } }, 
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } }); 

    res.status(200).json({ products });

  } catch (err) {
    console.log("SEARCH ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};



module.exports = { createProduct, getProducts, getProductById, updateProduct, deleteProduct, getProductsBySeller, addReview ,getReviewsForProduct ,searchProducts};