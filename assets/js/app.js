const state = {
  products: [],
  categories: [],
  activeCategory: "all",
  cart: null
};

const productsGrid = document.querySelector("#productsGrid");
const categoryMenu = document.querySelector("#categoryMenu");
const searchInput = document.querySelector("#searchInput");
const priceFilter = document.querySelector("#priceFilter");
const sortSelect = document.querySelector("#sortSelect");
const cartCount = document.querySelector("#cartCount");
const statusMessage = document.querySelector("#statusMessage");
const dialog = document.querySelector("#productDialog");
const productDetails = document.querySelector("#productDetails");

document.addEventListener("DOMContentLoaded", initCatalog);

async function initCatalog() {
  try {
    const dataPromise = StoreRepository.loadData();
    const data = await dataPromise;
    state.products = data.products;
    state.categories = data.categories;
    state.cart = await createCart(dataPromise);

    renderCategories();
    renderProducts();
    updateCartCounter();
    bindEvents();
  } catch (error) {
    statusMessage.textContent = error.message;
  }
}

function bindEvents() {
  categoryMenu.addEventListener("click", handleCategoryClick);
  productsGrid.addEventListener("click", handleProductClick);
  searchInput.addEventListener("input", renderProducts);
  priceFilter.addEventListener("input", renderProducts);
  sortSelect.addEventListener("change", renderProducts);
  document.querySelector(".close-dialog").addEventListener("click", () => dialog.close());
}

function renderCategories() {
  categoryMenu.innerHTML = state.categories
    .map((category) => `
      <button class="category-button ${category.id === state.activeCategory ? "active" : ""}" type="button" data-category="${category.id}">
        <span>${category.name}</span>
      </button>
    `)
    .join("");
}

function renderProducts() {
  const products = getFilteredProducts();

  if (!products.length) {
    productsGrid.innerHTML = "";
    statusMessage.textContent = "За вашим запитом товари не знайдено.";
    return;
  }

  statusMessage.textContent = `Знайдено товарів: ${products.length}`;
  productsGrid.innerHTML = products.map(renderProductCard).join("");
}

function getFilteredProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const maxPrice = Number(priceFilter.value);

  const filtered = state.products.filter((product) => {
    const matchesCategory = state.activeCategory === "all" || product.categoryId === state.activeCategory;
    const matchesQuery = product.name.toLowerCase().includes(query);
    const matchesPrice = !maxPrice || product.price <= maxPrice;
    return matchesCategory && matchesQuery && matchesPrice;
  });

  return filtered.sort((first, second) => {
    if (sortSelect.value === "price-asc") return first.price - second.price;
    if (sortSelect.value === "price-desc") return second.price - first.price;
    if (sortSelect.value === "rating") return second.rating - first.rating;
    return second.popularity - first.popularity;
  });
}

function renderProductCard(product) {
  const characteristics = Object.entries(product.characteristics)
    .slice(0, 5)
    .map(([key, value]) => `<li><span>${key}</span><strong>${value}</strong></li>`)
    .join("");

  return `
    <article class="product-card">
      <img src="${product.image}" alt="${product.name}">
      <div class="product-body">
        <div class="product-meta">
          <span class="badge">${product.getBadge()}</span>
          <span>★ ${product.rating}</span>
        </div>
        <h2>${product.name}</h2>
        <p>${product.description}</p>
        <ul class="spec-list">${characteristics}</ul>
        <div class="price-row">
          <span class="price">${product.priceUAH}</span>
          <span class="old-price">${formatPrice(product.oldPrice)}</span>
        </div>
        <div class="product-actions">
          <button class="secondary-button" type="button" data-action="details" data-id="${product.id}">Деталі</button>
          <button class="primary-button" type="button" data-action="add" data-id="${product.id}">До кошика</button>
        </div>
      </div>
    </article>
  `;
}

function handleCategoryClick(event) {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.activeCategory = button.dataset.category;
  renderCategories();
  renderProducts();
}

function handleProductClick(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  try {
    const product = findProduct(button.dataset.id);
    if (button.dataset.action === "add") {
      state.cart.add(product);
      updateCartCounter();
      statusMessage.textContent = `${product.name} додано до кошика.`;
    }
    if (button.dataset.action === "details") {
      showProductDetails(product);
    }
  } catch (error) {
    statusMessage.textContent = error.message;
  }
}

function findProduct(id) {
  const product = state.products.find((item) => item.id === Number(id));
  if (!product) {
    throw new Error("Товар не знайдено");
  }
  return product;
}

function showProductDetails(product) {
  const specs = Object.entries(product.characteristics)
    .map(([key, value]) => `<li><span>${key}</span><strong>${value}</strong></li>`)
    .join("");

  productDetails.innerHTML = `
    <div class="details-layout">
      <img src="${product.image}" alt="${product.name}">
      <div>
        <span class="badge">${product.getBadge()}</span>
        <h2>${product.name}</h2>
        <p>${product.description}</p>
        <ul class="spec-list">${specs}</ul>
        <div class="price-row">
          <span class="price">${product.priceUAH}</span>
          <span class="old-price">${formatPrice(product.oldPrice)}</span>
        </div>
        <button class="primary-button" id="dialogAddToCart" type="button">Додати до кошика</button>
      </div>
    </div>
  `;

  document.querySelector("#dialogAddToCart").addEventListener("click", () => {
    state.cart.add(product);
    updateCartCounter();
    dialog.close();
  });

  dialog.showModal();
}

function updateCartCounter() {
  cartCount.textContent = state.cart ? state.cart.count : 0;
}
