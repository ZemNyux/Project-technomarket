const cartItems = document.querySelector("#cartItems");
const cartTotal = document.querySelector("#cartTotal");
const cartMessage = document.querySelector("#cartMessage");
const clearCartButton = document.querySelector("#clearCart");
const orderForm = document.querySelector("#orderForm");

const cartState = {
  cart: null
};

document.addEventListener("DOMContentLoaded", initCart);

async function initCart() {
  try {
    const dataPromise = StoreRepository.loadData();
    cartState.cart = await createCart(dataPromise);
    renderCart();
    cartItems.addEventListener("click", handleCartClick);
    cartItems.addEventListener("input", handleQuantityChange);
    clearCartButton.addEventListener("click", clearCart);
    orderForm.addEventListener("submit", handleOrderSubmit);
  } catch (error) {
    cartMessage.textContent = error.message;
  }
}

function renderCart() {
  if (!cartState.cart.items.length) {
    cartItems.innerHTML = `<div class="empty-state">Кошик порожній. Додайте товари з каталогу.</div>`;
    cartTotal.textContent = "0 грн";
    return;
  }

  cartItems.innerHTML = cartState.cart.items.map((item) => `
    <article class="cart-item">
      <img src="${item.product.image}" alt="${item.product.name}">
      <div>
        <h2>${item.product.name}</h2>
        <p>${item.product.getShortInfo()}</p>
      </div>
      <label>
        К-сть
        <input type="number" min="1" value="${item.quantity}" data-id="${item.product.id}">
      </label>
      <strong>${formatPrice(item.total)}</strong>
      <button class="icon-button" type="button" data-remove="${item.product.id}" aria-label="Видалити">×</button>
    </article>
  `).join("");

  cartTotal.textContent = formatPrice(cartState.cart.total);
}

function handleCartClick(event) {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  cartState.cart.remove(button.dataset.remove);
  renderCart();
}

function handleQuantityChange(event) {
  if (!event.target.matches("input[data-id]")) return;
  try {
    cartState.cart.changeQuantity(event.target.dataset.id, event.target.value);
    renderCart();
  } catch (error) {
    cartMessage.textContent = error.message;
  }
}

function clearCart() {
  cartState.cart.clear();
  renderCart();
}

function handleOrderSubmit(event) {
  event.preventDefault();
  clearErrors();

  try {
    if (!cartState.cart.items.length) {
      throw new Error("Неможливо оформити замовлення: кошик порожній.");
    }

    const formData = new FormData(orderForm);
    const customer = {
      name: formData.get("name").trim(),
      email: formData.get("email").trim(),
      phone: formData.get("phone").trim(),
      address: formData.get("address").trim()
    };

    validateCustomer(customer);

    const order = new Order({
      customer,
      items: cartState.cart.items.map((item) => ({
        id: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price
      })),
      total: cartState.cart.total,
      delivery: formData.get("delivery"),
      newsletter: formData.get("newsletter") === "on"
    });

    StoreRepository.saveOrder(order);
    cartState.cart.clear();
    orderForm.reset();
    renderCart();
    cartMessage.textContent = `Замовлення №${order.id} оформлено успішно.`;
  } catch (error) {
    cartMessage.textContent = error.message;
  }
}

function validateCustomer(customer) {
  const rules = {
    name: /^[А-Яа-яІіЇїЄєҐґA-Za-z' -]{2,40}$/,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    phone: /^\+?380\d{9}$/,
    address: /^.{8,80}$/
  };

  Object.entries(rules).forEach(([field, rule]) => {
    if (!rule.test(customer[field])) {
      showError(field, "Перевірте правильність поля");
      throw new Error("Форма містить помилки.");
    }
  });
}

function showError(field, message) {
  const error = document.querySelector(`[data-error-for="${field}"]`);
  if (error) {
    error.textContent = message;
  }
}

function clearErrors() {
  document.querySelectorAll(".field-error").forEach((item) => {
    item.textContent = "";
  });
}
