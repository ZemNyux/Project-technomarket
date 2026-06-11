const adminMessage = document.querySelector("#adminMessage");
const userForm = document.querySelector("#userForm");
const categoryForm = document.querySelector("#categoryForm");
const productForm = document.querySelector("#productForm");
const categorySelect = document.querySelector("#categorySelect");
const usersList = document.querySelector("#usersList");
const ordersList = document.querySelector("#ordersList");

const adminState = {
  categories: []
};

document.addEventListener("DOMContentLoaded", initAdmin);

async function initAdmin() {
  try {
    const data = await StoreRepository.loadData();
    adminState.categories = data.categories;
    renderCategoryOptions();
    renderAdminLists();

    userForm.addEventListener("submit", handleUserSubmit);
    categoryForm.addEventListener("submit", handleCategorySubmit);
    productForm.addEventListener("submit", handleProductSubmit);
  } catch (error) {
    adminMessage.textContent = error.message;
  }
}

function handleUserSubmit(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(userForm));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email) || data.password.length < 6) {
    adminMessage.textContent = "Перевірте email та пароль.";
    return;
  }
  StoreRepository.saveUser(data);
  userForm.reset();
  renderAdminLists();
  adminMessage.textContent = "Модератора зареєстровано.";
}

function handleCategorySubmit(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(categoryForm));
  const category = StoreRepository.saveCategory({
    id: data.id.trim().toLowerCase(),
    name: data.name.trim(),
    icon: "box"
  });
  adminState.categories.push(category);
  categoryForm.reset();
  renderCategoryOptions();
  adminMessage.textContent = "Категорію додано.";
}

function handleProductSubmit(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(productForm));
  const product = StoreRepository.saveProduct({
    ...data,
    price: Number(data.price),
    oldPrice: Number(data.oldPrice || data.price),
    rating: Number(data.rating),
    popularity: Number(data.popularity),
    stock: Number(data.stock),
    characteristics: parseCharacteristics(data.characteristics)
  });
  productForm.reset();
  adminMessage.textContent = `Товар "${product.name}" додано до каталогу.`;
}

function parseCharacteristics(value) {
  return value
    .split("\n")
    .map((line) => line.split(":"))
    .filter((parts) => parts.length >= 2)
    .reduce((result, [key, ...rest]) => {
      result[key.trim()] = rest.join(":").trim();
      return result;
    }, {});
}

function renderCategoryOptions() {
  categorySelect.innerHTML = adminState.categories
    .filter((category) => category.id !== "all")
    .map((category) => `<option value="${category.id}">${category.name}</option>`)
    .join("");
}

function renderAdminLists() {
  const users = StoreRepository.getUsers();
  const orders = StoreRepository.getOrders();

  usersList.innerHTML = users.length
    ? users.map((user) => `<p><strong>${user.name}</strong><span>${user.email}</span></p>`).join("")
    : "<p>Користувачів ще немає.</p>";

  ordersList.innerHTML = orders.length
    ? orders.map((order) => `<p><strong>№${order.id}</strong><span>${formatPrice(order.total)} · ${order.status}</span></p>`).join("")
    : "<p>Замовлень ще немає.</p>";
}
