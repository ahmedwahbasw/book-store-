
const BASE_URL = "http://127.0.0.1:3000";
let cart = [];

// --- 1. INITIALIZATION & ROUTING ---
document.addEventListener("DOMContentLoaded", () => {
    const isLoggedIn = localStorage.getItem("isLoggedIn");
    const userRole = localStorage.getItem("userRole");
    const path = window.location.pathname;

    // Gatekeeper
    const isAuthPage = path.includes("login.html") || path.includes("signup.html");
    if (isLoggedIn !== "true" && !isAuthPage) {
        window.location.href = "login.html";
        return;
    }
    // Inside document.addEventListener("DOMContentLoaded", () => { ...
const isSuccess = localStorage.getItem("contactSuccess");
if (isSuccess === "true") {
    const successDiv = document.getElementById('form-success');
    const contactForm = document.getElementById('contact-form');
    const userName = localStorage.getItem("lastContactName");

    if (successDiv && contactForm) {
        contactForm.style.display = "none"; // Hide the form
        successDiv.innerHTML = `
            <div class="confirmation-box" style="padding: 20px; background: #d4edda; border: 1px solid #c3e6cb; border-radius: 8px;">
                <h2 style="color: #155724;">Message Sent!</h2>
                <p>Thank you, <strong>${userName}</strong>. We have your message.</p>
                <button onclick="window.location.href='products.html'">Back to Store</button>
            </div>
        `;
    }
    // Clean up the flag so the message doesn't stay there forever
    localStorage.removeItem("contactSuccess");
}

    // Attach Listeners by checking if element exists on current page
    const loginForm = document.getElementById('login-form');
    if (loginForm) loginForm.addEventListener('submit', handleLogin);

    const signupForm = document.getElementById('signup-form');
    if (signupForm) signupForm.addEventListener('submit', handleSignup);

    const addBookForm = document.getElementById('add-book-form');
    if (addBookForm) addBookForm.addEventListener('submit', handleAddBook);

    const addressForm = document.getElementById('address-form');
    if (addressForm) {
        renderCheckoutSummary(); // Only runs on checkout.html
        addressForm.addEventListener('submit', handlePlaceOrder);
    }
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContact);
    }

    const logoutLink = document.getElementById('logout-link');
    if (logoutLink) logoutLink.addEventListener('click', logout);

    // Load store data if on the products page
    if (document.getElementById('api-data-container')) {
        loadStoreBooks();
        if (userRole === "admin") {
            const adminSec = document.getElementById('admin-section');
            if (adminSec) adminSec.style.display = "block";
        }
    }
});

// --- 2. SHOPPING CART ---
function addToCart(name, price) {
    cart.push({ name: name, price: parseFloat(price) });
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    renderCart();
}

function renderCart() {
    const list = document.getElementById('cart-list');
    const totalDisp = document.getElementById('cart-total');
    if (!list || !totalDisp) return;

    list.innerHTML = cart.map((item, index) => `
        <li>
            ${item.name} - $${item.price.toFixed(2)} 
            <button type="button" onclick="removeFromCart(${index})" style="color:red; border:none; background:none; cursor:pointer;">[Remove]</button>
        </li>
    `).join('');

    const total = cart.reduce((sum, item) => sum + item.price, 0);
    totalDisp.innerText = total.toFixed(2);
}

function checkout() {
    if (cart.length === 0) return alert("Cart is empty!");
    // Pack data for the checkout page
    localStorage.setItem("pendingOrder", JSON.stringify(cart));
    window.location.href = "checkout.html";
}

// --- 3. AUTHENTICATION ---
async function handleLogin(e) {
    e.preventDefault();
    const userIn = document.getElementById('login-user').value;
    const passIn = document.getElementById('login-pass').value;

    try {
        const res = await fetch(`${BASE_URL}/users`);
        const users = await res.json();
        const user = users.find(u => u.username === userIn && u.password === passIn);

        if (user) {
            localStorage.setItem("isLoggedIn", "true");
            localStorage.setItem("userRole", user.role);
            window.location.href = "products.html";
        } else { alert("Invalid login!"); }
    } catch (err) { alert("Server error."); }
}

async function handleSignup(e) {
    e.preventDefault();
    const newUser = {
        username: document.getElementById('signup-user').value,
        password: document.getElementById('signup-pass').value,
        role: "user"
    };
    await fetch(`${BASE_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser)
    });
    alert("Signed up! Please login.");
    window.location.href = "login.html";
}

// --- 4. CRUD OPERATIONS ---
async function loadStoreBooks() {
    const container = document.getElementById('api-data-container');
    const userRole = localStorage.getItem("userRole");
    try {
        const res = await fetch(`${BASE_URL}/products`);
        const books = await res.json();

        container.innerHTML = books.map(book => {
            const escapedName = book.name.replace(/'/g, "\\'");
            const adminBtn = userRole === "admin" 
                ? `<button type="button" onclick="deleteBook('${book.id}')" class="btn-delete">Delete</button>` 
                : "";

            // Inside the books.map loop, update the return string:

            return `
                <div class="book-card">
                    <img src="${book.img}" onerror="this.src='https://via.placeholder.com/150'">
                    <div class="book-info">
                        <h3>${book.name}</h3>
                        <p>$${parseFloat(book.price).toFixed(2)}</p>
                        
                        <button type="button" class="btn-add" onclick="addToCart('${escapedName}', ${book.price})">Add to Cart</button>
                        ${adminBtn ? `<button type="button" class="btn-delete" onclick="deleteBook('${book.id}')">Delete</button>` : ""}
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) { container.innerHTML = "Server error."; }
}

async function handleAddBook(e) {
    e.preventDefault();
    const newBook = {
        name: document.getElementById('new-book-name').value,
        price: parseFloat(document.getElementById('new-book-price').value),
        img: document.getElementById('new-book-img').value
    };
    await fetch(`${BASE_URL}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newBook)
    });
    location.reload();
}

async function deleteBook(id) {
    if (!confirm("Remove this book?")) return;
    await fetch(`${BASE_URL}/products/${id}`, { method: "DELETE" });
    loadStoreBooks();
}

// --- 5. CHECKOUT FLOW ---
function renderCheckoutSummary() {
    const pending = JSON.parse(localStorage.getItem("pendingOrder"));
    if (!pending) return;
    const total = pending.reduce((sum, item) => sum + item.price, 0);
    document.getElementById('summary-count').innerText = pending.length;
    document.getElementById('summary-total').innerText = total.toFixed(2);
}

async function handlePlaceOrder(e) {
    e.preventDefault();
    console.log("Place Order started...");

    const pending = JSON.parse(localStorage.getItem("pendingOrder"));
    
    // Safety check: if pending is null, redirect immediately
    if (!pending) {
        window.location.href = "products.html";
        return;
    }

    const orderData = {
        customer: document.getElementById('cust-name').value,
        address: document.getElementById('cust-address').value,
        items: pending,
        // Get the total from the screen instead of re-calculating to avoid math errors
        total: document.getElementById('summary-total').innerText, 
        date: new Date().toLocaleString()
    };

    try {
        console.log("Sending data to server...");
        await fetch(`${BASE_URL}/orders`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(orderData)
        });

        console.log("Server responded. Redirecting...");
        localStorage.removeItem("pendingOrder");
        // No alert here - let's see if it redirects instantly
        window.location.href = "products.html"; 
        
    } catch (err) {
        console.error("FAILED:", err);
        alert("Server error. Check terminal.");
    }
}
async function handleContact(e) {
    if (e) e.preventDefault();
    
    const successDiv = document.getElementById('form-success');
    const contactForm = document.getElementById('contact-form');

    const msgData = {
        name: document.getElementById('name-field').value,
        email: document.getElementById('email-field').value,
        message: document.getElementById('message-field').value,
        date: new Date().toLocaleString()
    };

    try {
        const response = await fetch(`${BASE_URL}/inquiries`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(msgData)
        });

        if (response.ok) {
            // Save a "Flag" in the browser's memory
            localStorage.setItem("contactSuccess", "true");
            localStorage.setItem("lastContactName", msgData.name);
            
            // The page might refresh here because of Live Server, 
            // but the logic below in DOMContentLoaded will catch it.
            location.reload(); 
        }
    } catch (err) {
        console.error("Save failed:", err);
    }
}
function logout() {
    localStorage.clear();
    window.location.href = "login.html";
}