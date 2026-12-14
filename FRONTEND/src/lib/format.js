export const formatPrice = (amount = 0, currency = "INR") => {
  const symbols = { USD: "$", INR: "₹", EUR: "€" };
  const value = Number(amount).toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `${symbols[currency] || currency} ${value}`;
};
