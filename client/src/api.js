let token = localStorage.getItem("token") || "";
export function setToken(t) {
  token = t || "";
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}
export function getToken() {
  return token;
}

function headers(extra = {}) {
  const h = { "Content-Type": "application/json", ...extra };
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

export const api = {
  async get(url) {
    const res = await fetch(url, { headers: headers({}) });
    const text = await res.text();
    const body = text
      ? (() => {
          try {
            return JSON.parse(text);
          } catch {
            return { message: text };
          }
        })()
      : null;
    if (!res.ok) {
      const msg =
        body && (body.error || body.message)
          ? body.error || body.message
          : `${res.status} ${res.statusText}`;
      throw new Error(`GET ${url} failed: ${msg}`);
    }
    return body;
  },
  async post(url, body) {
    const res = await fetch(url, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const parsed = text
      ? (() => {
          try {
            return JSON.parse(text);
          } catch {
            return { message: text };
          }
        })()
      : null;
    if (!res.ok) {
      const msg =
        parsed && (parsed.error || parsed.message)
          ? parsed.error || parsed.message
          : `${res.status} ${res.statusText}`;
      throw new Error(`POST ${url} failed: ${msg}`);
    }
    return parsed;
  },
  async put(url, body) {
    const res = await fetch(url, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify(body),
    });
    const text = await res.text();
    const parsed = text
      ? (() => {
          try {
            return JSON.parse(text);
          } catch {
            return { message: text };
          }
        })()
      : null;
    if (!res.ok) {
      const msg =
        parsed && (parsed.error || parsed.message)
          ? parsed.error || parsed.message
          : `${res.status} ${res.statusText}`;
      throw new Error(`PUT ${url} failed: ${msg}`);
    }
    return parsed;
  },
  async del(url) {
    const res = await fetch(url, { method: "DELETE", headers: headers({}) });
    const text = await res.text();
    const parsed = text
      ? (() => {
          try {
            return JSON.parse(text);
          } catch {
            return { message: text };
          }
        })()
      : null;
    if (!res.ok) {
      const msg =
        parsed && (parsed.error || parsed.message)
          ? parsed.error || parsed.message
          : `${res.status} ${res.statusText}`;
      throw new Error(`DELETE ${url} failed: ${msg}`);
    }
    return parsed;
  },
  async login(email, password) {
    return this.post("/api/auth/login", { email, password });
  },
  async register(name, email, password, role) {
    return this.post("/api/auth/register", { name, email, password, role });
  },
  // Products
  async listProducts({
    q = "",
    category = "",
    minPrice = "",
    maxPrice = "",
  } = {}) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    return this.get(`/api/products?${params.toString()}`);
  },
  async getProduct(id) {
    return this.get(`/api/products/${id}`);
  },
  async createProduct(data) {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) fd.append(k, v);
    });
    const res = await fetch("/api/products", {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    if (!res.ok) throw new Error(`POST /api/products failed: ${res.status}`);
    return res.json();
  },
  async updateProduct(id, data) {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (v !== undefined && v !== null) fd.append(k, v);
    });
    const res = await fetch(`/api/products/${id}`, {
      method: "PUT",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    if (!res.ok)
      throw new Error(`PUT /api/products/${id} failed: ${res.status}`);
    return res.json();
  },
  async deleteProduct(id) {
    return this.del(`/api/products/${id}`);
  },
  // Cart
  async getCart() {
    return this.get("/api/cart");
  },
  async addToCart(productId, quantity = 1) {
    return this.post("/api/cart/add", { productId, quantity });
  },
  async updateCartItem(productId, quantity) {
    return this.put(`/api/cart/item/${productId}`, { quantity });
  },
  async removeCartItem(productId) {
    return this.del(`/api/cart/item/${productId}`);
  },
  async clearCart() {
    return this.post("/api/cart/clear", {});
  },
  // Orders
  async checkout(address, phone) {
    return this.post("/api/orders/checkout", { address, phone });
  },
  async myOrders() {
    return this.get("/api/orders/my");
  },
  async adminOrders() {
    return this.get("/api/orders");
  },
  async updateOrderStatus(id, status) {
    return this.put(`/api/orders/${id}/status`, { status });
  },
  // Analytics (admin)
  async analyticsSummary(params = {}) {
    const qs = new URLSearchParams();
    if (params.start) qs.set("start", params.start);
    if (params.end) qs.set("end", params.end);
    const q = qs.toString();
    return this.get(`/api/analytics/summary${q ? `?${q}` : ""}`);
  },
  async analyticsMonthlyRevenue(params = {}) {
    const qs = new URLSearchParams();
    if (params.start) qs.set("start", params.start);
    if (params.end) qs.set("end", params.end);
    const q = qs.toString();
    return this.get(`/api/analytics/monthly-revenue${q ? `?${q}` : ""}`);
  },
  async analyticsTopProducts(limit = 5, params = {}) {
    const qs = new URLSearchParams();
    qs.set("limit", String(limit));
    if (params.start) qs.set("start", params.start);
    if (params.end) qs.set("end", params.end);
    return this.get(`/api/analytics/top-products?${qs.toString()}`);
  },
  // Offers
  async listOffers() {
    return this.get("/api/offers");
  },
  async listActiveOffers() {
    return this.get("/api/offers/active");
  },
  async createOffer(data) {
    return this.post("/api/offers", data);
  },
  async updateOffer(id, data) {
    return this.put(`/api/offers/${id}`, data);
  },
  async deleteOffer(id) {
    return this.del(`/api/offers/${id}`);
  },
};
