const { subscribeToQueue, publishToQueue } = require("./broker");
const orderModel = require("../models/order.model");

module.exports = async function () {
  // A successful payment confirms the order (before this, paid orders stayed PENDING forever
  // and could still be cancelled / paid twice, and seller metrics never counted them).
  await subscribeToQueue("PAYMENT_ORDER.PAYMENT_COMPLETED", async ({ orderId }) => {
    const order = await orderModel.findOneAndUpdate(
      { _id: orderId, status: "PENDING" },
      { status: "CONFIRMED" },
      { new: true }
    );
    if (!order) return;
    await publishToQueue("ORDER_SELLER_DASHBOARD.ORDER_UPDATED", { _id: order._id, status: order.status });
    await publishToQueue("ORDER_PRODUCT.ORDER_CONFIRMED", {
      orderId: order._id,
      items: order.items.map((i) => ({ productId: i.product, quantity: i.quantity })),
    });
  });
};
