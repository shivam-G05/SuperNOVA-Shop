const { subscribeToQueue, publishToQueue } = require("./broker");
const productModel = require("../models/product.model");

module.exports = async function () {
  // Paid order -> reduce stock (clamped at 0) and keep the seller-dashboard copy in sync
  await subscribeToQueue("ORDER_PRODUCT.ORDER_CONFIRMED", async ({ items = [] }) => {
    for (const { productId, quantity } of items) {
      const updated = await productModel.findByIdAndUpdate(
        productId,
        [{ $set: { stock: { $max: [0, { $subtract: [{ $ifNull: ["$stock", 0] }, Number(quantity) || 0] }] } } }],
        { new: true }
      );
      if (updated) await publishToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_STOCK_UPDATED", { _id: updated._id, stock: updated.stock });
    }
  });
};
