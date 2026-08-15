import api from "./api";


export async function getStocks(
  search = ""
) {
  const response =
    await api.get(
      "market/stocks/",
      {
        params:
          search
            ? {
                search,
              }
            : {},
      }
    );

  return response.data;
}


export async function getStock(id) {
  const response =
    await api.get(
      `market/stocks/${id}/`
    );

  return response.data;
}


/*
 * Refresh ONLY one selected stock.
 */
export async function refreshStock(id) {
  const response =
    await api.post(
      `market/stocks/${id}/refresh/`
    );

  return response.data;
}


/*
 * General market status/order-processing
 * endpoint.
 *
 * This no longer downloads all stock prices.
 */
export async function generateMarketTick() {
  const response =
    await api.post(
      "market/tick/"
    );

  return response.data;
}