"use strict";

const clothingSizes = ["S", "M", "L", "XL"];
const products = [
  { id: "nightshift-hoodie", name: "Nightshift Hoodie", category: "Tops", color: "Washed black", price: 86, sizes: clothingSizes, description: "A heavyweight fleece pullover with a dropped shoulder, roomy hood, and kangaroo pocket." },
  { id: "signal-tee", name: "Signal Tee", category: "Tops", color: "Chalk", price: 42, sizes: clothingSizes, description: "A boxy cotton tee with a ribbed collar and a small graphic inspired by a radio waveform." },
  { id: "transit-cargo", name: "Transit Cargo", category: "Bottoms", color: "Dark moss", price: 98, sizes: ["28", "30", "32", "34", "36"], description: "Wide-leg nylon cargos with roomy flap pockets and adjustable hems." },
  { id: "relay-cap", name: "Relay Cap", category: "Accessories", color: "Oxide", price: 32, sizes: ["One size"], description: "A six-panel brushed twill cap with an embroidered mark and an adjustable back strap." },
  { id: "frequency-vest", name: "Frequency Vest", category: "Tops", color: "Graphite", price: 74, sizes: clothingSizes, description: "A zip-front utility vest with patch pockets and a relaxed cut for layering." },
  { id: "watch-beanie", name: "Watch Beanie", category: "Accessories", color: "Stone", price: 28, sizes: ["One size"], description: "A folded-cuff rib knit beanie in a soft, textured stone gray." },
];
const inventory = new Map(products.map((product) => [product.id, product]));
const chapters = [
  { title: "Dead Air", description: "Heavyweight layers for the hours after dark.", caption: "From the Dead Air lookbook", product: products[0] },
  { title: "Off Band", description: "A boxy cut and a quieter color palette.", product: products[1] },
  { title: "Night Transit", description: "Roomy nylon cargos for long nights on the move.", product: products[2] },
];
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const money = (price) => usd.format(price);
const asset = (product) => "./assets/" + product.id + ".png";
const storageKey = "static-relay-bag-v1";
const chapterButtons = [...document.querySelectorAll("[data-chapter-button]")];
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const hero = document.querySelector(".hero");
const grid = document.querySelector("#product-grid");
const productDialog = document.querySelector("#product-dialog");
const bagDialog = document.querySelector("#bag-dialog");
const addForm = document.querySelector("#add-to-bag");
const bagLines = document.querySelector("#bag-lines");
const checkout = document.querySelector("#demo-checkout");
const checkoutStatus = document.querySelector("#checkout-status");

let activeProduct;
let bag = [];
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) {
    bag = saved.filter((line) => line && inventory.get(line.id)?.sizes.includes(line.size)
      && Number.isInteger(line.quantity) && line.quantity > 0);
  }
} catch {
  // The bag still works for the current page when storage is unavailable.
}

function showChapter(index) {
  if (String(index) === hero.dataset.chapter) return;
  const chapter = chapters[index];
  hero.dataset.chapter = index;
  document.querySelector("#campaign-title").textContent = chapter.title;
  document.querySelector("#campaign-description").textContent = chapter.description;
  document.querySelector("#campaign-caption").textContent = chapter.caption ?? chapter.product.name + " / " + chapter.product.color;

  const previousImage = document.querySelector("#campaign-image");
  const nextImage = previousImage.cloneNode(false);
  nextImage.src = asset(chapter.product);
  previousImage.replaceWith(nextImage);
  chapterButtons.forEach((button, position) => button.setAttribute("aria-pressed", String(position === index)));
  document.querySelector("#chapter-status").textContent = chapter.title + ". " + chapter.description;
}

chapterButtons.forEach((button, index) => button.addEventListener("click", () => showChapter(index)));

function renderProducts(category) {
  const visible = category === "All" ? products : products.filter((product) => product.category === category);
  document.querySelector("#product-count").textContent = visible.length + (visible.length === 1 ? " item" : " items");
  grid.innerHTML = visible.map((product) => `
    <button type="button" class="product-card" data-product="${product.id}" aria-haspopup="dialog">
      <span class="product-photo">
        <img src="${asset(product)}" alt="" width="512" height="512" loading="lazy">
      </span>
      <span class="product-label"><span>${product.name}</span><span>${money(product.price)}</span></span>
      <span class="product-color">${product.color}</span>
    </button>`).join("");
}

filterButtons.forEach((button) => button.addEventListener("click", () => {
  filterButtons.forEach((filter) => filter.setAttribute("aria-pressed", String(filter === button)));
  renderProducts(button.dataset.filter);
}));

grid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-product]");
  if (!card) return;
  activeProduct = inventory.get(card.dataset.product);
  const image = document.querySelector("#detail-image");
  image.src = asset(activeProduct);
  image.alt = activeProduct.name + " in " + activeProduct.color.toLowerCase();
  document.querySelector("#detail-category").textContent = activeProduct.category + " / " + activeProduct.color;
  document.querySelector("#product-title").textContent = activeProduct.name;
  document.querySelector("#detail-price").textContent = money(activeProduct.price);
  document.querySelector("#detail-description").textContent = activeProduct.description;
  document.querySelector("#size-options").innerHTML = activeProduct.sizes.map((size) => `
    <label><input type="radio" name="size" value="${size}" required ${activeProduct.sizes.length === 1 ? "checked" : ""}><span>${size}</span></label>`).join("");
  const fit = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent = "Fit & sizing";
  summary.style.cursor = "pointer";
  fit.append(summary, activeProduct.category === "Bottoms" ? "Choose your waist measurement in inches. The leg is cut wide." : activeProduct.category === "Tops" ? "Choose your usual letter size for the intended relaxed silhouette. Size up for extra layering room." : activeProduct.description);
  document.querySelector("#size-fieldset details")?.remove();
  document.querySelector("#size-fieldset").append(fit);
  productDialog.showModal();
  productDialog.querySelector(".close").focus();
});

function renderBag() {
  const count = bag.reduce((sum, line) => sum + line.quantity, 0);
  const total = bag.reduce((sum, line) => sum + inventory.get(line.id).price * line.quantity, 0);
  document.querySelector("#bag-count").textContent = count;
  document.querySelector("#bag-total").textContent = money(total);
  checkout.disabled = count === 0;
  checkoutStatus.textContent = "";
  checkout.textContent = "Preview checkout";
  bagLines.innerHTML = count === 0 ? '<p class="empty">Your bag is empty.</p>' : bag.map((line, index) => {
    const product = inventory.get(line.id);
    return `<article class="bag-line">
      <img src="${asset(product)}" alt="">
      <div><h3>${product.name}</h3><p>${product.color} / ${line.size}</p>
        <div class="quantity">
          <button type="button" data-line="${index}" data-change="-1" aria-label="Decrease quantity of ${product.name}, ${line.size}">−</button>
          <span aria-label="Quantity ${line.quantity}">${line.quantity}</span>
          <button type="button" data-line="${index}" data-change="1" aria-label="Increase quantity of ${product.name}, ${line.size}">+</button>
        </div>
      </div>
      <strong>${money(product.price * line.quantity)}</strong>
    </article>`;
  }).join("");
}

function updateBag() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(bag));
  } catch {
    // Continue with the in-memory bag.
  }
  renderBag();
}

addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const size = new FormData(addForm).get("size");
  const line = bag.find((item) => item.id === activeProduct.id && item.size === size);
  if (line) line.quantity += 1;
  else bag.push({ id: activeProduct.id, size, quantity: 1 });
  updateBag();
  productDialog.close();
  bagDialog.showModal();
});

bagLines.addEventListener("click", (event) => {
  const button = event.target.closest("[data-line]");
  if (!button) return;
  const index = Number(button.dataset.line);
  const change = Number(button.dataset.change);
  const line = bag[index];
  line.quantity += change;
  const removed = line.quantity === 0;
  if (removed) bag.splice(index, 1);
  updateBag();
  const nextIndex = Math.min(index, bag.length - 1);
  const nextButton = bagLines.querySelector(`[data-line="${nextIndex}"][data-change="${change}"]`);
  (nextButton ?? bagDialog.querySelector(".close")).focus();
});

document.querySelector("#open-bag").addEventListener("click", () => bagDialog.showModal());
checkout.addEventListener("click", () => {
  if (!bag.length) return;
  if (checkout.textContent === "Close preview") {
    checkoutStatus.replaceChildren();
    checkout.textContent = "Preview checkout";
    return;
  }
  const heading = document.createElement("strong");
  heading.textContent = "Order preview";
  const lines = bag.map(line => {
    const product = inventory.get(line.id);
    const row = document.createElement("span");
    row.style.display = "block";
    row.textContent = line.quantity+" × "+product.name+" / "+line.size+" · "+money(product.price*line.quantity);
    return row;
  });
  checkoutStatus.replaceChildren(heading,...lines,"Merchandise total "+document.querySelector("#bag-total").textContent+" · Demo only. No payment or order.");
  checkout.textContent = "Close preview";
  checkoutStatus.scrollIntoView({block:"nearest"});
});
document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
});
[productDialog, bagDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
});

renderProducts("All");
renderBag();
