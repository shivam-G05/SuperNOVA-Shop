const {tool}=require('@langchain/core/tools');
const {z}=require("zod");
const axios=require('axios');

const searchProduct = tool(async({ query, token }) => {
    console.log("search product called with query:", query);
    const response = await axios.get(`https://api.shivamg.me/api/products?q=${encodeURIComponent(query)}&limit=5`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
    // keep the payload small for the model: only what it needs to answer / add to cart
    const items = (response.data?.data || []).map((p) => ({ id: p._id, title: p.title, category: p.category, price: p.price, stock: p.stock }));
    return JSON.stringify(items);
}, {
    name: "searchProduct",
    description: "Search for products based on a query",
    schema: z.object({  // Change inputSchema to schema
        query: z.string().describe("The search query for products")
    })
})


const addProductToCart = tool(async ({ productId, qty = 1, token }) => {


    const response = await axios.post(`https://api.shivamg.me/api/cart/items`, {
        productId,
        qty
    }, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })

    return `Added product with id ${productId} (qty: ${qty}) to cart`


}, {
    name: "addProductToCart",
    description: "Add a product to the shopping cart",
    schema: z.object({
        productId: z.string().describe("The id of the product to add to the cart"),
        qty: z.number().describe("The quantity of the product to add to the cart").default(1),
    })
})

module.exports={searchProduct,addProductToCart}
