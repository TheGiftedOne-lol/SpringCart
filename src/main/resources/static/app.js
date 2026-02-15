// --- State Management ---
const state = {
    user: null, // { id, name, role }
    cart: { items: [], total: 0 },
    products: [],
    orders: [],
    currentPage: 'home',
    selectedProduct: null,
    loading: false,
    searchQuery: ''
};

// --- API Helper ---
const API_BASE = '/SpringCart';

async function apiCall(endpoint, method = 'GET', body = null, isMultipart = false) {
    const options = {
        method: method,
        headers: {}
    };

    if (!isMultipart) {
        options.headers['Content-Type'] = 'application/json';
        if (body) options.body = JSON.stringify(body);
    } else {
        // For multipart, do not set Content-Type header manually; fetch does it
        options.body = body;
    }

    try {
        const response = await fetch(API_BASE + endpoint, options);
        if (!response.ok) {
            const errorText = await response.text();
            // Try to parse JSON error if possible
            try {
                const jsonError = JSON.parse(errorText);
                if (jsonError.message && jsonError.message.includes("Duplicate entry")) {
                    throw new Error("Email already registered. Please sign in.");
                }
                throw new Error(jsonError.message || jsonError.error || `HTTP error! status: ${response.status}`);
            } catch (e) {
                // If parsing fails, check text content
                if (errorText.includes("Duplicate entry")) {
                    throw new Error("Email already registered. Please sign in.");
                }
                throw new Error(errorText || `HTTP error! status: ${response.status}`);
            }
        }
        // Some endpoints might return empty body (e.g. DELETE)
        const text = await response.text();
        return text ? JSON.parse(text) : null;
    } catch (error) {
        console.error('API Error:', error);
        showToast(error.message, 'error');
        throw error;
    }
}

// --- UI Rendering ---

function render() {
    const app = document.getElementById('app');
    app.innerHTML = ''; // Clear current view

    // Render Header
    renderHeader();

    // Render Main Content based on Route
    const main = document.createElement('main');
    app.appendChild(main);

    if (state.loading) {
        main.innerHTML = '<div class="loader"></div>';
        return;
    }

    switch (state.currentPage) {
        case 'home':
            renderHome(main);
            break;
        case 'product':
            renderProductDetails(main);
            break;
        case 'login':
            renderLogin(main);
            break;
        case 'register':
            renderRegister(main);
            break;
        case 'cart':
            renderCart(main);
            break;
        case 'orders':
            renderOrders(main);
            break;
        case 'admin':
            renderAdmin(main);
            break;
        default:
            renderHome(main);
    }
}

function renderHeader() {
    const header = document.createElement('header');

    const logo = document.createElement('a');
    logo.className = 'logo';
    logo.href = '#';
    logo.innerHTML = 'Spring<span>Cart</span>';
    logo.onclick = (e) => { e.preventDefault(); navigate('home'); };

    const searchBar = document.createElement('div');
    searchBar.className = 'nav-search';
    searchBar.innerHTML = `
        <input type="text" id="searchInput" placeholder="Search SpringCart" value="${state.searchQuery}">
        <button onclick="handleSearch()">🔍</button>
    `;

    const navLinks = document.createElement('div');
    navLinks.className = 'nav-links';

    if (state.user) {
        const userLink = document.createElement('div');
        userLink.className = 'nav-item';
        userLink.innerHTML = `<span>Hello, ${state.user.name}</span><span>Account & Lists</span>`;
        userLink.onclick = () => navigate('orders');

        const cartLink = document.createElement('div');
        cartLink.className = 'nav-item cart-icon';
        cartLink.innerHTML = `🛒 <span class="cart-count">${state.cart.items ? state.cart.items.length : 0}</span>`;
        cartLink.onclick = () => navigate('cart');

        const logoutLink = document.createElement('div');
        logoutLink.className = 'nav-item';
        logoutLink.innerHTML = `<span>Sign</span><span>Out</span>`;
        logoutLink.onclick = logout;

        navLinks.append(userLink, cartLink, logoutLink);

        if (state.user.role === 'Admin') {
            const adminLink = document.createElement('div');
            adminLink.className = 'nav-item';
            adminLink.innerHTML = `<span>Admin</span><span>Panel</span>`;
            adminLink.onclick = () => navigate('admin');
            navLinks.insertBefore(adminLink, logoutLink);
        }

    } else {
        const loginLink = document.createElement('div');
        loginLink.className = 'nav-item';
        loginLink.innerHTML = `<span>Hello, Sign in</span><span>Account & Lists</span>`;
        loginLink.onclick = () => navigate('login');
        navLinks.appendChild(loginLink);
    }

    header.append(logo, searchBar, navLinks);
    document.getElementById('app').appendChild(header);

    // Add enter key listener for search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function (e) {
            if (e.key === 'Enter') {
                handleSearch();
            }
        });
    }
}

function updateCartCount() {
    const countSpan = document.querySelector('.cart-count');
    if (countSpan) {
        countSpan.textContent = state.cart.items ? state.cart.items.length : 0;
    }
}

function renderHome(container) {
    const hero = document.createElement('div');
    hero.className = 'hero';
    container.appendChild(hero);

    const grid = document.createElement('div');
    grid.className = 'product-grid';

    // Filter products based on search query
    const filteredProducts = state.products.filter(prod =>
        prod.name.toLowerCase().includes(state.searchQuery.toLowerCase()) ||
        (prod.category && prod.category.toLowerCase().includes(state.searchQuery.toLowerCase()))
    );

    if (filteredProducts.length === 0) {
        grid.innerHTML = '<p style="text-align:center; width:100%; padding: 20px;">No products found.</p>';
    } else {
        filteredProducts.forEach(prod => {
            const card = document.createElement('div');
            card.className = 'product-card';
            // Make the whole card clickable to go to details
            card.onclick = (e) => {
                // Prevent navigation if clicking the "Add to Cart" button directly
                if (e.target.tagName === 'BUTTON') return;
                viewProduct(prod);
            };

            // Determine stock display
            let stockDisplay;
            let isOutOfStock = prod.stock <= 0;

            if (isOutOfStock) {
                stockDisplay = '<span style="color: #ba0933;">Currently Unavailable</span>';
            } else if (prod.stock < 10) {
                stockDisplay = `<span style="color: #b12704;">Only ${prod.stock} left in stock - order soon.</span>`;
            } else {
                stockDisplay = '<span style="color: #067d62;">In Stock</span>';
            }

            // Image handling
            let imageHtml = `<div class="product-image-placeholder">${prod.name.charAt(0)}</div>`;
            imageHtml = `<img src="${API_BASE}/products/${prod.id}/image" alt="${prod.name}"
                style="width:100%; height:180px; object-fit:contain; margin-bottom:15px;"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
                <div class="product-image-placeholder" style="display:none">${prod.name.charAt(0)}</div>`;

            card.innerHTML = `
                ${imageHtml}
                <h3 class="product-title">${prod.name}</h3>
                <div class="product-category">${prod.category || 'General'}</div>
                <div class="product-price"><span>$</span>${prod.price}</div>
                <div class="stock-status">${stockDisplay}</div>
                <button class="btn" ${isOutOfStock ? 'disabled style="background-color:#ccc; cursor:not-allowed;"' : ''} onclick="addToCart(${prod.id})">${isOutOfStock ? 'Out of Stock' : 'Add to Cart'}</button>
            `;
            grid.appendChild(card);
        });
    }

    container.appendChild(grid);
}

function renderProductDetails(container) {
    const prod = state.selectedProduct;
    if (!prod) {
        navigate('home');
        return;
    }

    const detailsContainer = document.createElement('div');
    detailsContainer.className = 'product-details-container';

    let stockDisplay;
    let isOutOfStock = prod.stock <= 0;

    if (isOutOfStock) {
        stockDisplay = '<span style="color: #ba0933; font-size: 1.2rem;">Currently Unavailable</span>';
    } else if (prod.stock < 10) {
        stockDisplay = `<span style="color: #b12704; font-size: 1.2rem;">Only ${prod.stock} left in stock - order soon.</span>`;
    } else {
        stockDisplay = `<span style="color: #067d62; font-size: 1.2rem;">In Stock (${prod.stock} available)</span>`;
    }

    // Image handling
    let imageHtml = `<div class="product-image-large">${prod.name.charAt(0)}</div>`;
    imageHtml = `<img src="${API_BASE}/products/${prod.id}/image" alt="${prod.name}"
        style="width:400px; height:400px; object-fit:contain; background:#fff;"
        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex'">
        <div class="product-image-large" style="display:none">${prod.name.charAt(0)}</div>`;

    detailsContainer.innerHTML = `
        <div class="product-details-layout">
            ${imageHtml}
            <div class="product-info-section">
                <h1>${prod.name}</h1>
                <div class="product-category">Category: ${prod.category || 'General'}</div>
                <div class="product-price-large">$${prod.price}</div>
                <div class="stock-status">${stockDisplay}</div>

                <div class="product-description">
                    <h3>About this item</h3>
                    <p>${prod.desci || 'No description available.'}</p>
                </div>
            </div>
            <div class="action-section">
                <div class="product-price-large">$${prod.price}</div>
                <div class="stock-status">${stockDisplay}</div>

                ${!isOutOfStock ? `
                    <label class="qty-selector">Qty:
                        <select id="qtySelect">
                            <option value="1">1</option>
                            <option value="2">2</option>
                            <option value="3">3</option>
                            <option value="4">4</option>
                            <option value="5">5</option>
                        </select>
                    </label>
                    <button class="btn" onclick="addToCart(${prod.id}, parseInt(document.getElementById('qtySelect').value))">Add to Cart</button>
                ` : '<button class="btn" disabled style="background-color:#ccc; cursor:not-allowed;">Out of Stock</button>'}
                <button class="btn btn-secondary mt-20" onclick="navigate('home')">Back to Results</button>
            </div>
        </div>
    `;

    container.appendChild(detailsContainer);
}

function renderLogin(container) {
    const box = document.createElement('div');
    box.className = 'auth-container';
    box.innerHTML = `
        <h1>Sign-In</h1>
        <form onsubmit="handleLogin(event)">
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="loginEmail" required>
            </div>
            <div class="form-group">
                <label>Password (Numeric)</label>
                <input type="number" id="loginPass" required>
            </div>
            <button type="submit" class="btn">Continue</button>
        </form>
        <div class="mt-20 text-center">
            <p>New to SpringCart?</p>
            <button class="btn btn-secondary" onclick="navigate('register')">Create your SpringCart account</button>
        </div>
    `;
    container.appendChild(box);
}

function renderRegister(container) {
    const box = document.createElement('div');
    box.className = 'auth-container';
    box.innerHTML = `
        <h1>Create Account</h1>
        <form onsubmit="handleRegister(event)">
            <div class="form-group">
                <label>Your name</label>
                <input type="text" id="regName" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="regEmail" required>
            </div>
            <div class="form-group">
                <label>Password (Numeric)</label>
                <input type="number" id="regPass" required>
            </div>
            <div class="form-group">
                <label>Role (User/Admin)</label>
                <input type="text" id="regRole" value="User">
            </div>
            <button type="submit" class="btn">Create your SpringCart account</button>
        </form>
        <div class="mt-20 text-center">
            <p>Already have an account? <a href="#" onclick="navigate('login')">Sign in</a></p>
        </div>
    `;
    container.appendChild(box);
}

function renderCart(container) {
    const cartBox = document.createElement('div');
    cartBox.className = 'cart-container';

    if (!state.cart.items || state.cart.items.length === 0) {
        cartBox.innerHTML = `
            <h2>Your SpringCart is empty.</h2>
            <p>Check your Saved for later items below or <a href="#" onclick="navigate('home')">continue shopping</a>.</p>
        `;
    } else {
        cartBox.innerHTML = `<h2>Shopping Cart</h2>`;
        let total = 0;

        state.cart.items.forEach(item => {
            // Note: Backend CartItems only has productId and quantity. We need to find product details from state.products
            // If products are not loaded, we might show just ID. Ideally, we should fetch product details.
            // For this demo, we assume state.products is populated or we do a best effort lookup.
            const product = state.products.find(p => p.id === item.productId) || { name: `Product #${item.productId}`, price: 0, stock: 0 };
            const itemTotal = product.price * item.quantity;
            total += itemTotal;

            const itemRow = document.createElement('div');
            itemRow.className = 'cart-item';
            itemRow.innerHTML = `
                <div class="cart-item-details">
                    <h3>${product.name}</h3>
                    <p>Price: $${product.price}</p>
                    <div class="cart-item-actions">
                        <span>Qty: </span>
                        <button class="qty-btn" onclick="updateCartItemQty(${item.productId}, ${item.quantity - 1})">-</button>
                        <span>${item.quantity}</span>
                        <button class="qty-btn" onclick="updateCartItemQty(${item.productId}, ${item.quantity + 1})">+</button>
                        <span style="margin: 0 10px;">|</span>
                        <a href="#" onclick="removeFromCart(${item.productId})" style="color: #007185; text-decoration: none; font-size: 0.9rem;">Delete</a>
                    </div>
                    ${item.quantity > product.stock ? `<p class="error-msg">Only ${product.stock} available!</p>` : ''}
                </div>
                <div class="cart-item-price">
                    <strong>$${itemTotal.toFixed(2)}</strong>
                </div>
            `;
            cartBox.appendChild(itemRow);
        });

        const totalRow = document.createElement('div');
        totalRow.className = 'cart-total';
        totalRow.innerHTML = `Subtotal (${state.cart.items.length} items): $${total.toFixed(2)}`;

        const checkoutBtn = document.createElement('button');
        checkoutBtn.className = 'btn';
        checkoutBtn.textContent = 'Proceed to Checkout';
        checkoutBtn.onclick = () => placeOrder(total);

        cartBox.appendChild(totalRow);
        cartBox.appendChild(checkoutBtn);
    }
    container.appendChild(cartBox);
}

function renderOrders(container) {
    const title = document.createElement('h2');
    title.textContent = 'Your Orders';
    container.appendChild(title);

    if (state.orders.length === 0) {
        container.innerHTML += '<p>No orders placed yet.</p>';
        return;
    }

    // Sort orders by ID descending (newest first)
    const sortedOrders = [...state.orders].sort((a, b) => b.id - a.id);

    sortedOrders.forEach(order => {
        const card = document.createElement('div');
        card.className = 'order-card';

        // Format date properly
        let dateStr = 'Unknown Date';
        if (order.now) {
            // Backend sends LocalDateTime array [year, month, day, hour, minute, second, nano]
            // or ISO string depending on serialization.
            // If it's an array:
            if (Array.isArray(order.now)) {
                const [year, month, day, hour, minute] = order.now;
                dateStr = new Date(year, month - 1, day, hour, minute).toLocaleString();
            } else {
                // If string
                dateStr = new Date(order.now).toLocaleString();
            }
        }

        card.innerHTML = `
            <div class="order-header">
                <div>
                    <span>ORDER PLACED</span><br>
                    <span>${dateStr}</span>
                </div>
                <div>
                    <span>TOTAL</span><br>
                    <span>$${order.totalAmount}</span>
                </div>
                <div>
                    <span>ORDER # ${order.id}</span>
                </div>
            </div>
            <div class="order-body">
                <h3>Status: <span class="status-badge status-${order.orderStatus === 'Completed' || order.orderStatus === 'Paid' ? 'completed' : 'pending'}">${order.orderStatus}</span></h3>
                ${order.orderStatus !== 'Paid' ? `<button class="btn" onclick="openPaymentModal(${order.id})">Pay Now</button>` : ''}
            </div>
        `;
        container.appendChild(card);
    });
}

function renderAdmin(container) {
    const box = document.createElement('div');
    box.className = 'cart-container';
    box.innerHTML = `
        <h2>Admin Dashboard</h2>
        <div class="section">
            <h3>Add New Product</h3>
            <form onsubmit="handleAddProduct(event)">
                <div class="form-group"><input id="prodName" placeholder="Name" required></div>
                <div class="form-group"><input id="prodDesc" placeholder="Description"></div>
                <div class="form-group"><input id="prodPrice" type="number" placeholder="Price" required></div>
                <div class="form-group"><input id="prodStock" type="number" placeholder="Stock" required></div>
                <div class="form-group"><input id="prodCat" placeholder="Category"></div>
                <div class="form-group">
                    <label>Product Image</label>
                    <input type="file" id="prodImage" accept="image/*">
                </div>
                <button type="submit" class="btn">Add Product</button>
            </form>
        </div>

        <div class="section mt-20">
            <h3>Manage Inventory</h3>
            <p>Select a product to update stock or delete:</p>
            <select id="adminProdSelect" onchange="populateStockField()">
                <option value="">-- Select Product --</option>
                ${state.products.map(p => `<option value="${p.id}">${p.name} (Current: ${p.stock})</option>`).join('')}
            </select>
            <div class="form-group mt-20">
                <input type="number" id="adminNewStock" placeholder="New Stock Quantity">
            </div>
            <div class="form-group">
                <label>Update Image (Optional)</label>
                <input type="file" id="adminUpdateImage" accept="image/*">
            </div>
            <div style="display: flex; gap: 10px;">
                <button class="btn" onclick="updateProductStock()">Update Stock & Image</button>
                <button class="btn" style="background-color: #ba0933; border-color: #a0082d;" onclick="deleteProduct()">Delete Product</button>
            </div>
        </div>

        <div class="section mt-20">
            <h3>All Orders</h3>
            <button class="btn btn-secondary" onclick="fetchAllOrders()">Refresh Orders List</button>
            <div id="adminOrdersList"></div>
        </div>
    `;
    container.appendChild(box);
}

function populateStockField() {
    const select = document.getElementById('adminProdSelect');
    const prodId = parseInt(select.value);
    const product = state.products.find(p => p.id === prodId);
    if (product) {
        document.getElementById('adminNewStock').value = product.stock;
    }
}

async function updateProductStock() {
    const select = document.getElementById('adminProdSelect');
    const prodId = parseInt(select.value);
    const newStock = parseInt(document.getElementById('adminNewStock').value);
    const imageFile = document.getElementById('adminUpdateImage').files[0];

    if (!prodId || isNaN(newStock)) {
        showToast('Please select a product and enter valid stock', 'error');
        return;
    }

    const product = state.products.find(p => p.id === prodId);
    if (!product) return;

    const formData = new FormData();
    // Update the product object with new stock
    const updatedProduct = { ...product, stock: newStock };

    formData.append('prod', new Blob([JSON.stringify(updatedProduct)], { type: 'application/json' }));
    formData.append('role', state.user.role);

    if (imageFile) {
        formData.append('imagefile', imageFile);
    } else {
        formData.append('imagefile', new Blob([""], { type: 'application/octet-stream' }), "empty.png");
    }

    try {
        await apiCall('/products', 'POST', formData, true);
        showToast('Product updated successfully');
        fetchProducts();
        setTimeout(() => render(), 500);
    } catch (e) {
        showToast('Failed to update product', 'error');
    }
}

async function deleteProduct() {
    const select = document.getElementById('adminProdSelect');
    const prodId = parseInt(select.value);

    if (!prodId) {
        showToast('Please select a product to delete', 'error');
        return;
    }

    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        await apiCall(`/products/${prodId}?role=${state.user.role}`, 'DELETE');
        showToast('Product deleted successfully');
        fetchProducts();
        setTimeout(() => render(), 500);
    } catch (e) {
        showToast('Failed to delete product', 'error');
    }
}

// --- Logic & Actions ---

function navigate(page) {
    state.currentPage = page;
    render();
    if (page === 'home') fetchProducts();
    if (page === 'cart') fetchCart();
    if (page === 'orders') fetchOrders();
    if (page === 'admin') fetchProducts(); // Ensure products are loaded for inventory management
}

function viewProduct(product) {
    state.selectedProduct = product;
    navigate('product');
}

function handleSearch() {
    const query = document.getElementById('searchInput').value;
    state.searchQuery = query;
    navigate('home');
}

async function fetchProducts() {
    state.loading = true;
    render();
    try {
        const products = await apiCall('/products');
        state.products = Array.isArray(products) ? products : [];
    } catch (e) {
        console.error(e);
        state.products = [];
    } finally {
        state.loading = false;
        render();
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const pass = parseInt(document.getElementById('loginPass').value);

    // Since backend doesn't have a dedicated login endpoint that returns user by email/pass,
    // we have to simulate it by fetching all users and filtering (NOT SECURE for production, but fits current backend constraints).
    // Or we can try to find a user by ID if the user knows it.
    // But the request is to use Email and Password.
    // I will fetch all users and check credentials client-side as a workaround for the missing backend auth endpoint.

    try {
        const users = await apiCall('/ApUsers'); // Assuming this returns list of users
        const user = users.find(u => u.email === email && u.password === pass);

        if (user) {
            state.user = user;
            // Clear previous user's data from state
            state.cart = { items: [], total: 0 };
            state.orders = [];

            showToast(`Welcome back, ${user.name}`);
            navigate('home');
        } else {
            showToast('Invalid email or password', 'error');
        }
    } catch (err) {
        showToast('Login failed', 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const body = {
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        password: parseInt(document.getElementById('regPass').value),
        role: document.getElementById('regRole').value
    };
    try {
        const user = await apiCall('/Register', 'POST', body);
        state.user = user;
        showToast('Account created! Please login with ID: ' + user.id);
        // Auto-login or ask to login
        // For simplicity, let's navigate to login page so they can see their ID
        navigate('login');
    } catch (err) {
        // Error is already handled in apiCall, but we can do specific UI updates here if needed
    }
}

async function handleAddProduct(e) {
    e.preventDefault();
    if (!state.user || state.user.role !== 'Admin') {
        showToast('Unauthorized', 'error');
        return;
    }

    const name = document.getElementById('prodName').value;
    const desci = document.getElementById('prodDesc').value;
    const price = parseFloat(document.getElementById('prodPrice').value);
    const stock = parseInt(document.getElementById('prodStock').value);
    const category = document.getElementById('prodCat').value;
    const imageFile = document.getElementById('prodImage').files[0];

    if (!imageFile) {
        showToast('Please select an image', 'error');
        return;
    }

    const prod = {
        name: name,
        desci: desci,
        price: price,
        stock: stock,
        category: category
    };

    const formData = new FormData();
    // Append product as JSON blob
    formData.append('prod', new Blob([JSON.stringify(prod)], { type: 'application/json' }));
    formData.append('role', state.user.role);
    formData.append('imagefile', imageFile);

    try {
        await apiCall('/products', 'POST', formData, true); // true for isMultipart
        showToast('Product Added');
        // Clear form
        document.getElementById('prodName').value = '';
        document.getElementById('prodPrice').value = '';
        document.getElementById('prodStock').value = '';
        document.getElementById('prodImage').value = '';
        fetchProducts(); // Refresh list
    } catch (err) {
        showToast('Failed to add product', 'error');
    }
}

async function addToCart(productId, quantity = 1) {
    if (!state.user) {
        navigate('login');
        return;
    }

    // Check stock before adding
    const product = state.products.find(p => p.id === productId);
    if (!product) return;

    // Calculate current quantity in cart
    let currentQtyInCart = 0;
    if (state.cart.items) {
        const existingItem = state.cart.items.find(i => i.productId === productId);
        if (existingItem) {
            currentQtyInCart = existingItem.quantity;
        }
    }

    if (currentQtyInCart + quantity > product.stock) {
        showToast(`Cannot add more. Only ${product.stock} available.`, 'error');
        return;
    }

    try {
        // 1. Get existing cart
        let currentCart = { userid: state.user.id, items: [] };
        try {
            const fetchedCart = await apiCall(`/cart/${state.user.id}`);
            if (fetchedCart) currentCart = fetchedCart;
        } catch (e) {
            // Cart might not exist yet
        }

        // 2. Update items
        let existingItem = null;
        if (currentCart.items) {
             existingItem = currentCart.items.find(i => i.productId === productId);
        } else {
            currentCart.items = [];
        }

        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            currentCart.items.push({ productId: productId, quantity: quantity });
        }

        // 3. Save
        const updatedCart = await apiCall('/cart/add', 'POST', currentCart);
        state.cart = updatedCart || currentCart;
        showToast('Added to Cart');
        updateCartCount(); // Update count without re-rendering header
    } catch (err) {
        showToast('Failed to add to cart', 'error');
    }
}

async function updateCartItemQty(productId, newQty) {
    if (newQty < 1) {
        // If quantity goes below 1, treat as remove
        removeFromCart(productId);
        return;
    }

    // Check stock limit
    const product = state.products.find(p => p.id === productId);
    if (product && newQty > product.stock) {
        showToast(`Cannot increase. Only ${product.stock} available.`, 'error');
        return;
    }

    // Update local state first for responsiveness
    const item = state.cart.items.find(i => i.productId === productId);
    if (item) {
        item.quantity = newQty;
    }

    // Send full updated cart to backend
    try {
        const updatedCart = await apiCall('/cart/add', 'POST', state.cart);
        state.cart = updatedCart || state.cart;
        render(); // Re-render cart to show new totals
    } catch (e) {
        showToast('Failed to update quantity', 'error');
    }
}

async function fetchCart() {
    if (!state.user) return;
    try {
        const cart = await apiCall(`/cart/${state.user.id}`);
        state.cart = cart || { items: [] };
        render();
    } catch (e) {
        state.cart = { items: [] };
        render();
    }
}

async function removeFromCart(productId) {
    try {
        // We filter out the item from the local cart state and send the updated cart to backend
        // This avoids the confusing delete endpoint
        const newItems = state.cart.items.filter(i => i.productId !== productId);
        const updatedCart = { ...state.cart, items: newItems };
        await apiCall('/cart/add', 'POST', updatedCart);
        state.cart = updatedCart;
        render();
    } catch (e) {
        showToast('Error removing item', 'error');
    }
}

async function placeOrder(total) {
    // Final stock check before placing order
    for (const item of state.cart.items) {
        const product = state.products.find(p => p.id === item.productId);
        if (product && item.quantity > product.stock) {
            showToast(`Item '${product.name}' exceeds available stock (${product.stock}). Please update cart.`, 'error');
            return;
        }
    }

    try {
        const order = {
            userid: state.user.id,
            totalAmount: total,
            orderStatus: 'Pending'
        };
        const placedOrder = await apiCall('/orders/place', 'POST', order);
        showToast('Order placed successfully!');

        // Clear cart
        const emptyCart = { ...state.cart, items: [] };
        await apiCall('/cart/add', 'POST', emptyCart);
        state.cart = emptyCart;

        // Immediately open payment modal for this specific order
        if (placedOrder && placedOrder.id) {
            openPaymentModal(placedOrder.id);
        } else {
            navigate('orders');
        }
    } catch (e) {
        showToast('Failed to place order', 'error');
    }
}

async function fetchOrders() {
    if (!state.user) return;
    try {
        if (state.user.role === 'Admin') {
            const orders = await apiCall(`/orders/admin?role=Admin`);
            state.orders = Array.isArray(orders) ? orders : [orders];
        } else {
            try {
                // Backend limitation: get(userid) returns one order by ID.
                // We try to fetch order with ID = user.id just in case.
                const orders = await apiCall(`/orders/${state.user.id}`);
                state.orders = Array.isArray(orders) ? orders : (orders ? [orders] : []);
            } catch(e) {
                state.orders = [];
            }
        }
        render();
    } catch (e) {
        console.error(e);
    }
}

async function fetchAllOrders() {
    if (!state.user || state.user.role !== 'Admin') return;
    try {
        const orders = await apiCall(`/orders/admin?role=Admin`);
        const list = document.getElementById('adminOrdersList');
        list.innerHTML = '';
        if (Array.isArray(orders)) {
            orders.forEach(o => {
                const div = document.createElement('div');
                div.style.borderBottom = '1px solid #ccc';
                div.style.padding = '10px';
                div.innerHTML = `Order #${o.id} - User ${o.userid} - $${o.totalAmount} - ${o.orderStatus}`;
                list.appendChild(div);
            });
        }
    } catch (e) {
        showToast('Failed to fetch orders', 'error');
    }
}

// --- Payment Modal Logic ---
function openPaymentModal(orderId) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
        <div class="modal">
            <h2>Select Payment Method</h2>
            <div class="form-group">
                <label>Payment Mode</label>
                <select id="payModeSelect">
                    <option value="CARD">Credit/Debit Card</option>
                    <option value="UPI">UPI</option>
                </select>
            </div>
            <div class="modal-actions">
                <button class="btn btn-secondary" onclick="closeModalAndNavigate()">Cancel</button>
                <button class="btn" onclick="confirmPayment(${orderId})">Pay Now</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
}

function closeModal() {
    const modal = document.querySelector('.modal-overlay');
    if (modal) modal.remove();
}

function closeModalAndNavigate() {
    closeModal();
    navigate('orders');
}

async function confirmPayment(orderId) {
    const mode = document.getElementById('payModeSelect').value;
    closeModal();

    try {
        const payment = {
            orderId: orderId,
            paymentStatus: 'Paid',
            paymentMode: mode
        };
        await apiCall('/payments/pay', 'POST', payment);
        showToast('Payment Successful');
        navigate('orders'); // Go to orders page to see updated status
    } catch (e) {
        showToast('Payment failed', 'error');
    }
}

function logout() {
    state.user = null;
    state.cart = { items: [] };
    navigate('home');
}

// --- Toast Notification ---
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.style.cssText = `
        position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
        background: ${type === 'error' ? '#ba0933' : '#067d62'};
        color: white; padding: 10px 20px; border-radius: 4px; z-index: 2000;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2); animation: fadein 0.3s;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

// --- Init ---
window.onload = () => {
    navigate('home');
};
