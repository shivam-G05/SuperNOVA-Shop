const { subscribeToQueue } = require("./broker");
const userModel = require("../models/user.model");
const productModel = require("../models/product.model");
const orderModel = require("../models/order.model");
const paymentModel = require("../models/payment.model");

module.exports = async function () {
  await subscribeToQueue(
    "AUTH_SELLER_DASHBOARD.USER_CREATED",
    async (user) => {
      try {
        await userModel.create(user);
      } catch (err) {
        if (err.code === 11000) {
          console.log("⚠️ User already exists");
          return;
        }
        throw err;
      }
    }
  );
  await subscribeToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_DELETED", async (product) => {
    await productModel.findByIdAndDelete(product._id);
  });
  await subscribeToQueue(
    "PRODUCT_SELLER_DASHBOARD.PRODUCT_CREATED",
    async (product) => {
      await productModel.create(product);
    }
  );

  await subscribeToQueue(
    "ORDER_SELLER_DASHBOARD.ORDER_CREATED",
    async (order) => {
      await orderModel.create(order);
    }
  );

  await subscribeToQueue("PRODUCT_SELLER_DASHBOARD.PRODUCT_STOCK_UPDATED", async ({ _id, stock }) => {
    await productModel.findByIdAndUpdate(_id, { stock });
  });

  await subscribeToQueue(
    "ORDER_SELLER_DASHBOARD.ORDER_UPDATED",
    async ({ _id, status }) => {
      await orderModel.findByIdAndUpdate(_id, { status });
    }
  );

  await subscribeToQueue(
    "PAYMENT_SELLER_DASHBOARD.PAYMENT_CREATED",
    async (payment) => {
      await paymentModel.create(payment);
    }
  );

  await subscribeToQueue(
    "PAYMENT_SELLER_DASHBOARD.PAYMENT_UPDATED",
    async (payment) => {
      await paymentModel.findOneAndUpdate(
        { orderId: payment.orderId },
        payment,
        { new: true }
      );
    }
  );
};
