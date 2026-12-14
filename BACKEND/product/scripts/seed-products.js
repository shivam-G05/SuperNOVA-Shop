/**
 * Replace the demo catalogue with real products.
 *
 * Runs INSIDE the product container so it can reuse the service's own models, DB connection
 * and RabbitMQ publisher (so the seller-dashboard service stays in sync):
 *
 *   docker cp scripts/seed-products.js   product:/app/scripts/seed-products.js
 *   docker cp scripts/seed-products.json product:/app/scripts/seed-products.json
 *   docker exec -e SELLER_ID=<sellerObjectId> -e REMOVE_IDS=id1,id2 -e DRY_RUN=1 product node scripts/seed-products.js
 *
 * Env:
 *   SELLER_ID   (required) owner of the inserted products
 *   REMOVE_IDS  optional comma separated product ids to delete first
 *   DRY_RUN=1   only print what would happen
 *
 * The script is idempotent: products whose title already exists are skipped.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Product = require("../src/models/product.model");
const broker = require("../src/broker/broker");
let brokerWarned = false;
// Best-effort: the DB is the source of truth; the queue only keeps the seller-dashboard copy in sync.
const publish = async (queue, data) => {
  try {
    await Promise.race([broker.publishToQueue(queue, data), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 8000))]);
  } catch (e) {
    if (!brokerWarned) { console.warn("WARN: RabbitMQ publish failed (" + e.message + ") - seller-dashboard will not be notified"); brokerWarned = true; }
  }
};

(async () => {
  const sellerId = process.env.SELLER_ID;
  if (!sellerId) throw new Error("SELLER_ID is required");
  const dry = process.env.DRY_RUN === "1";
  const removeIds = (process.env.REMOVE_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, "seed-products.json"), "utf8"));

  await mongoose.connect(process.env.MONGO_URI || process.env.MONGO_URL);

  // 1) back up + remove unwanted products
  const toRemove = removeIds.length ? await Product.find({ _id: { $in: removeIds } }) : [];
  console.log("BACKUP_JSON_START");
  console.log(JSON.stringify(toRemove));
  console.log("BACKUP_JSON_END");
  for (const p of toRemove) {
    console.log(`${dry ? "[dry-run] would remove" : "removing"}: ${p._id} ${p.title}`);
    if (!dry) {
      await Product.findByIdAndDelete(p._id);
      await publish("PRODUCT_SELLER_DASHBOARD.PRODUCT_DELETED", p);
    }
  }

  // 2) insert real products (skip titles that already exist)
  const existing = new Set((await Product.find({}, "title")).map((p) => p.title));
  let added = 0;
  for (const item of seed) {
    if (existing.has(item.title)) { console.log("skip (exists):", item.title); continue; }
    const doc = { title: item.title, description: item.description, category: item.category, price: item.price, stock: item.stock, images: item.images, seller: sellerId };
    console.log(`${dry ? "[dry-run] would add" : "adding"}: ${item.category} | ${item.title} | ₹${item.price.amount}`);
    if (!dry) {
      const created = await Product.create(doc);
      await publish("PRODUCT_SELLER_DASHBOARD.PRODUCT_CREATED", created);
    }
    added++;
  }
  console.log(`done. ${dry ? "would add" : "added"} ${added}, removed ${toRemove.length}. total now: ${await Product.countDocuments()}`);
  await new Promise((r) => setTimeout(r, 1500)); // let queued messages flush
  await mongoose.disconnect();
  process.exit(0);
})().catch((e) => { console.error("SEED FAILED:", e.message); process.exit(1); });
