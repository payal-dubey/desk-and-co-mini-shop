# Desk & Co. – Mini E-Commerce App

InternCircle · Fullstack Web Development · Project 05

A small stationery shop built with plain HTML, CSS and JavaScript (no frameworks, no build step). All products are made up and **no real payment is taken**.

**Live app:** _add your GitHub Pages link here_

## Features
- Product catalogue rendered from a JavaScript array of objects
- Category filter and search
- Cart with add, increase/decrease quantity and remove
- Item count and grand total calculated with `reduce`
- Coupon code `SAVE10` (10% off) and delivery rule
- Checkout preview in a `<dialog>`, clearly labelled as a demonstration
- Cart saved in `localStorage`, so it survives a reload
- Responsive layout; the cart table becomes stacked cards on phones

## How totals are calculated
| Step | Rule |
|------|------|
| Subtotal | sum of `price × quantity` for every cart item |
| Discount | 10% of subtotal when `SAVE10` is applied (rounded) |
| Delivery | ₹40 if the amount after discount is under ₹500, otherwise free; ₹0 for an empty cart |
| Grand total | subtotal − discount + delivery |

Prices are stored as numbers and formatted only for display with `toLocaleString('en-IN', { style: 'currency', currency: 'INR' })`. Items are looked up by product `id`, not array position.

## Run locally
Open the folder in VS Code and use **Live Server**, or open `index.html` in a browser.

## Files
- `index.html` – page structure and checkout dialog
- `style.css` – styling and responsive rules
- `app.js` – product data, cart state, totals and rendering
