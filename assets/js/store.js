const DATA_URL = "data/products.json";
const PRODUCTS_KEY = "tm_products";
const CATEGORIES_KEY = "tm_categories";
const ORDERS_KEY = "tm_orders";
const USERS_KEY = "tm_users";
const CART_COOKIE = "tm_cart";

class Category {
  constructor({ id, name, icon = "box" }) {
    this.id = id;
    this.name = name;
    this.icon = icon;
  }
}

class Product {
  constructor(product) {
    this.id = Number(product.id);
    this.categoryId = product.categoryId;
    this.type = product.type || "base";
    this.name = product.name;
    this.price = Number(product.price);
    this.oldPrice = Number(product.oldPrice || product.price);
    this.rating = Number(product.rating || 0);
    this.popularity = Number(product.popularity || 0);
    this.stock = Number(product.stock || 0);
    this.image = product.image;
    this.description = product.description;
    this.characteristics = product.characteristics || {};
  }

  get priceUAH() {
    return `${this.price.toLocaleString("uk-UA")} грн`;
  }

  set quantity(value) {
    this.stock = Math.max(0, Number(value));
  }

  getBadge() {
    return "Товар";
  }

  getShortInfo() {
    return `${this.name} - ${this.priceUAH}`;
  }
}

class ElectronicsProduct extends Product {
  getBadge() {
    return "Електроніка";
  }
}

class AccessoryProduct extends Product {
  getBadge() {
    return "Аксесуар";
  }
}

class ClothingProduct extends Product {
  getBadge() {
    return "Гаджет";
  }
}

class CartItem {
  constructor(product, quantity = 1) {
    this.product = product;
    this.quantity = quantity;
  }

  get total() {
    return this.product.price * this.quantity;
  }

  set count(value) {
    const nextValue = Number(value);
    this.quantity = Number.isFinite(nextValue) && nextValue > 0 ? nextValue : 1;
  }
}

class Cart {
  constructor(items = []) {
    this.items = items;
  }

  add(product, quantity = 1) {
    const existing = this.items.find((item) => item.product.id === product.id);
    if (existing) {
      existing.count = existing.quantity + quantity;
    } else {
      this.items.push(new CartItem(product, quantity));
    }
    this.save();
  }

  remove(productId) {
    this.items = this.items.filter((item) => item.product.id !== Number(productId));
    this.save();
  }

  changeQuantity(productId, quantity) {
    const item = this.items.find((cartItem) => cartItem.product.id === Number(productId));
    if (!item) {
      throw new Error("Товар не знайдено у кошику");
    }
    item.count = quantity;
    this.save();
  }

  clear() {
    this.items = [];
    this.save();
  }

  get total() {
    return this.items.reduce((sum, item) => sum + item.total, 0);
  }

  get count() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  save() {
    const data = this.items.map((item) => ({
      id: item.product.id,
      quantity: item.quantity
    }));
    CookieStorage.set(CART_COOKIE, JSON.stringify(data), 14);
  }
}

class Order {
  constructor({ customer, items, total, delivery, newsletter }) {
    this.id = Date.now();
    this.customer = customer;
    this.items = items;
    this.total = total;
    this.delivery = delivery;
    this.newsletter = newsletter;
    this.createdAt = new Date().toISOString();
    this.status = "new";
  }
}

class CookieStorage {
  static set(name, value, days) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${date.toUTCString()}; path=/`;
  }

  static get(name) {
    const cookies = document.cookie.split(";").map((cookie) => cookie.trim());
    const found = cookies.find((cookie) => cookie.startsWith(`${name}=`));
    return found ? decodeURIComponent(found.split("=").slice(1).join("=")) : "";
  }
}

class StoreRepository {
  static async loadData() {
    const savedProducts = localStorage.getItem(PRODUCTS_KEY);
    const savedCategories = localStorage.getItem(CATEGORIES_KEY);

    if (savedProducts && savedCategories) {
      return {
        products: JSON.parse(savedProducts).map(createProduct),
        categories: JSON.parse(savedCategories).map((item) => new Category(item))
      };
    }

    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error("Не вдалося завантажити товари");
    }
    const data = await response.json();
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(data.products));
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(data.categories));

    return {
      products: data.products.map(createProduct),
      categories: data.categories.map((item) => new Category(item))
    };
  }

  static saveProduct(product) {
    const products = JSON.parse(localStorage.getItem(PRODUCTS_KEY) || "[]");
    const nextProduct = { ...product, id: Date.now(), oldPrice: product.oldPrice || product.price };
    products.push(nextProduct);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
    return createProduct(nextProduct);
  }

  static saveCategory(category) {
    const categories = JSON.parse(localStorage.getItem(CATEGORIES_KEY) || "[]");
    categories.push(category);
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
    return new Category(category);
  }

  static saveUser(user) {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    users.push({ ...user, id: Date.now(), role: "moderator" });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  static saveOrder(order) {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
    orders.push(order);
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }

  static getOrders() {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
  }

  static getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  }
}

function createProduct(product) {
  if (product.type === "electronics") {
    return new ElectronicsProduct(product);
  }
  if (product.type === "accessory") {
    return new AccessoryProduct(product);
  }
  if (product.type === "clothing") {
    return new ClothingProduct(product);
  }
  return new Product(product);
}

function formatPrice(value) {
  return `${Number(value).toLocaleString("uk-UA")} грн`;
}

async function createCart(productsPromise) {
  const { products } = await productsPromise;
  let savedItems = [];
  try {
    savedItems = JSON.parse(CookieStorage.get(CART_COOKIE) || "[]");
  } catch (error) {
    savedItems = [];
  }

  const items = savedItems
    .map((savedItem) => {
      const product = products.find((item) => item.id === Number(savedItem.id));
      return product ? new CartItem(product, Number(savedItem.quantity)) : null;
    })
    .filter(Boolean);

  return new Cart(items);
}
