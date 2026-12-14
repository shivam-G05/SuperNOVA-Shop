import axios from 'axios';
import { API_BASE } from "../../config";

const PAGE_SIZE = 20; // backend caps every page at 20 items
const MAX_PAGES = 15;

/* Fetch the whole catalogue (the API returns at most 20 products per request). */
export const asyncgetproducts = async () => {
  const all = [];
  try {
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await axios.get(`${API_BASE}/api/products`, {
        params: { limit: PAGE_SIZE, skip: page * PAGE_SIZE },
        withCredentials: true,
      });
      const batch = res.data?.data || [];
      all.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }
  } catch (err) {
    console.error("Error fetching products:", err);
  }
  return all;
};

/* Fetch a single product by id. Returns null when it does not exist. */
export const asyncgetproductbyid = async (id) => {
  try {
    const res = await axios.get(`${API_BASE}/api/products/${id}`, { withCredentials: true });
    return res.data?.data || null;
  } catch (err) {
    console.error("Error fetching product:", err);
    return null;
  }
};



const BASE_URL = `${API_BASE}/api/products`;

/* ===============================
   Get all seller products
================================ */
export const asyncgetSellerProducts = async () => {
  try {
    const res = await axios.get(
      `${BASE_URL}/seller`,
      { withCredentials: true }
    );
    return res.data.data;
  } catch (err) {
    console.log('Error fetching seller products:', err);
  }
};


/* ===============================
   Create product
================================ */
export const asynccreateProduct = async (productData) => {
  try {
    const formData = new FormData();
    formData.append('title', productData.title);
    formData.append('description', productData.description);
    formData.append('priceAmount', productData.priceAmount);
    formData.append('priceCurrency', productData.priceCurrency);
    formData.append('stock', productData.stock);
    formData.append('category', productData.category);

    productData.images.forEach((image) => {
      formData.append('images', image);
    });

    const res = await axios.post(
      `${BASE_URL}`,
      formData,
      {
        withCredentials: true,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return res.data;
  } catch (err) {
    console.log('Error creating product:', err);
  }
};


/* ===============================
   Update product
================================ */
export const asyncupdateProduct = async (productId, productData) => {
  try {
    const updateData = {
      title: productData.title,
      description: productData.description,
      price: {
        amount: productData.priceAmount,
        currency: productData.priceCurrency,
      },
      stock: productData.stock,
    };

    const res = await axios.patch(
      `${BASE_URL}/${productId}`,
      updateData,
      { withCredentials: true }
    );

    return res.data;
  } catch (err) {
    console.log('Error updating product:', err);
  }
};


/* ===============================
   Delete product
================================ */
export const asyncdeleteProduct = async (productId) => {
  try {
    const res = await axios.delete(
      `${BASE_URL}/${productId}`,
      { withCredentials: true }
    );

    return res.data;
  } catch (err) {
    console.log('Error deleting product:', err);
  }
};
export const asyncsearchproducts = async (query) => {
  try {
    const res = await axios.get(`${API_BASE}/api/products`, {
      params: { q: query },
      withCredentials: true,
    });
    return res.data?.data || [];
  } catch (err) {
    console.error(err);
    return [];
  }
};
