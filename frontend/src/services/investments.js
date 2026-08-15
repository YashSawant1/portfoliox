import api from "./api";


export async function getDashboard() {
  const response = await api.get(
    "investments/dashboard/"
  );

  return response.data;
}


export async function getPortfolio() {
  const response = await api.get(
    "investments/portfolio/"
  );

  return response.data;
}


export async function updatePortfolio(
  data
) {
  const response = await api.patch(
    "investments/portfolio/",
    data
  );

  return response.data;
}


export async function getHoldings() {
  const response = await api.get(
    "investments/holdings/"
  );

  return response.data;
}


export async function getOrders() {
  const response = await api.get(
    "investments/orders/"
  );

  return response.data;
}


export async function createOrder(
  data
) {
  const response = await api.post(
    "investments/orders/",
    data
  );

  return response.data;
}


export async function cancelOrder(
  id
) {
  const response = await api.post(
    `investments/orders/${id}/cancel/`
  );

  return response.data;
}