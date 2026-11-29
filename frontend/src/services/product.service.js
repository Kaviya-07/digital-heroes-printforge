import api from "./api";

export async function getDivisions() {
  const response = await api.get("/products/divisions");
  return response.data.data;
}

export async function getCategories(division) {
  const response = await api.get("/products/categories", {
    params: division ? { division } : {},
  });

  return response.data.data;
}

export async function getProducts(filters = {}) {
  const response = await api.get("/products", {
    params: filters,
  });

  return response.data.data;
}

export async function getFeaturedProducts() {
  const result = await getProducts({
    featured: "true",
    limit: 4,
    page: 1,
  });

  return result.products || [];
}

export async function getProductDetails(slug) {
  const response = await api.get(`/products/${slug}`);
  return response.data.data;
}

export async function calculatePrice(configuration) {
  const response = await api.post(
    "/pricing/calculate",
    configuration
  );

  return response.data.data;
}