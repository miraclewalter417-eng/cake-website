// Initial Mock Data (Prices in Naira)
const initialCakes = [
    {
        id: 1,
        name: "Strawberry Shortcake Elegance",
        price: 25000,
        image: "assets/cake1.png",
        description: "Light vanilla sponge layered with fresh strawberry compote and Madagascar vanilla bean cream."
    },
    {
        id: 2,
        name: "Vanilla Blossom",
        price: 35000,
        image: "assets/cake2.png",
        description: "Delicate vanilla bean cake adorned with edible spring flowers and silken buttercream."
    },
    {
        id: 3,
        name: "Crimson Velvet Tier",
        price: 55000,
        image: "assets/cake3.png",
        description: "Luxurious multi-tiered red velvet cake enveloped in rich, tangy cream cheese frosting."
    }
];

// Global state
let localCakes = JSON.parse(localStorage.getItem('cakes')) || initialCakes;
let apiCakes = [];
let filteredCakes = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let messages = JSON.parse(localStorage.getItem('messages')) || [];
let users = JSON.parse(localStorage.getItem('users')) || [];
let registeredUsers = JSON.parse(localStorage.getItem('registeredUsers')) || [];
let orders = JSON.parse(localStorage.getItem('orders')) || [];
let bankDetails = JSON.parse(localStorage.getItem('bankDetails')) || {
    name: "GTBank",
    accNumber: "0123456789",
    accName: "Lumière Confections Ltd"
};
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
let activities = JSON.parse(localStorage.getItem('activities')) || [
    { text: 'Dashboard initialized successfully', time: 'Just now' }
];
let activeChatUserId = null;
let tempProofImage = null;

// Guest Identification
let currentGuestId = localStorage.getItem('currentGuestId');
if (!currentGuestId) {
    currentGuestId = 'GUEST-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    localStorage.setItem('currentGuestId', currentGuestId);
}

// Effective User ID for tracking and chat
function getUserId() {
    return currentUser ? currentUser.email : currentGuestId;
}

// Initialize LocalStorage
if (!localStorage.getItem('cakes')) {
    localStorage.setItem('cakes', JSON.stringify(initialCakes));
}

// Notifications (Toasts)
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// Activity Logging
function logActivity(text, type = 'info') {
    activities.unshift({
        text: text,
        type: type,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    if (activities.length > 10) activities.pop();
    localStorage.setItem('activities', JSON.stringify(activities));
    renderActivities();
}

function renderActivities() {
    const list = document.getElementById('dashboard-activity');
    if (!list) return;

    list.innerHTML = '';
    activities.forEach(act => {
        let icon = 'fa-info-circle';
        if (act.text.includes('order')) icon = 'fa-shopping-cart';
        if (act.text.includes('user') || act.text.includes('Welcome')) icon = 'fa-user-plus';
        if (act.text.includes('message')) icon = 'fa-comment-dots';

        list.innerHTML += `
            <div class="activity-item">
                <div class="activity-icon"><i class="fas ${icon}"></i></div>
                <div class="activity-info">
                    <p>${act.text}</p>
                    <span>${act.time}</span>
                </div>
            </div>
        `;
    });
}

// Custom Confirm Modal
let confirmCallback = null;

function showConfirmModal(title, message, onConfirm) {
    const modal = document.getElementById('confirmModal');
    if (!modal) return;

    document.getElementById('confirmTitle').innerText = title;
    document.getElementById('confirmMessage').innerText = message;
    
    confirmCallback = onConfirm;
    modal.classList.add('active');
    
    document.getElementById('confirmBtn').onclick = () => {
        if (confirmCallback) confirmCallback();
        closeConfirmModal();
    };
}

function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.classList.remove('active');
    confirmCallback = null;
}

// AUTH LOGIC
function openAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.add('active');
}

function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('active');
}

let activeAuthTab = 'register';
function switchAuthTab(tab) {
    activeAuthTab = tab;
    document.getElementById('tab-register').classList.toggle('active', tab === 'register');
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('authTitle').innerText = tab === 'register' ? 'Create Account' : 'Welcome Back';
    document.getElementById('authSubmitBtn').innerText = tab === 'register' ? 'Join Lumière' : 'Login';
    document.getElementById('nameField').style.display = tab === 'register' ? 'block' : 'none';
}

function handleAuthSubmit(event) {
    event.preventDefault();
    const email = document.getElementById('authEmail').value;
    const pass = document.getElementById('authPass').value;
    const name = document.getElementById('regName').value;

    if (activeAuthTab === 'register') {
        if (registeredUsers.find(u => u.email === email)) {
            showToast("Email already registered!", "error");
            return;
        }
        const newUser = { name, email, pass, id: email };
        registeredUsers.push(newUser);
        localStorage.setItem('registeredUsers', JSON.stringify(registeredUsers));
        currentUser = newUser;
        logActivity(`New user registered: ${name}`, 'user');
    } else {
        const user = registeredUsers.find(u => u.email === email && u.pass === pass);
        if (!user) {
            showToast("Invalid email or password!", "error");
            return;
        }
        currentUser = user;
        logActivity(`${user.name} logged in`, 'info');
    }

    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    updateAuthUI();
    closeAuthModal();
    trackVisit(); 
    showToast(`Welcome, ${currentUser.name}!`);
}

function updateAuthUI() {
    const loginBtn = document.getElementById('loginBtn');
    const userProfile = document.getElementById('userProfile');
    const userNameDisplay = document.getElementById('userNameDisplay');

    if (currentUser) {
        if (loginBtn) loginBtn.style.display = 'none';
        if (userProfile) {
            userProfile.style.display = 'flex';
            userNameDisplay.innerText = currentUser.name;
        }
    } else {
        if (loginBtn) loginBtn.style.display = 'block';
        if (userProfile) userProfile.style.display = 'none';
    }
}

function logout() {
    const name = currentUser ? currentUser.name : "User";
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateAuthUI();
    showToast("Logged out successfully.");
    logActivity(`${name} logged out`, 'info');
}

// User Tracking
function trackVisit() {
    if (window.location.pathname.includes('admin.html')) return;

    const id = getUserId();
    let user = users.find(u => u.id === id);
    if (!user) {
        user = {
            id: id,
            name: currentUser ? currentUser.name : "Guest",
            status: currentUser ? 'Member' : 'Visitor',
            lastVisit: new Date().toLocaleString(),
            orders: 0,
            totalSpent: 0
        };
        users.push(user);
    } else {
        user.lastVisit = new Date().toLocaleString();
        if (currentUser) {
            user.name = currentUser.name;
            if (user.status === 'Visitor') user.status = 'Member';
        }
    }
    localStorage.setItem('users', JSON.stringify(users));
}

// CHECKOUT & ORDERS
function checkout() {
    if (!currentUser) {
        showToast("Please login to place an order", "error");
        openAuthModal();
        return;
    }
    if (cart.length === 0) {
        showToast("Your cart is empty", "error");
        return;
    }

    const modal = document.getElementById('checkoutModal');
    const total = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    
    document.getElementById('checkoutTotal').innerText = `₦${total.toLocaleString()}`;
    document.getElementById('displayBankName').innerText = bankDetails.name;
    document.getElementById('displayAccNumber').innerText = bankDetails.accNumber;
    document.getElementById('displayAccName').innerText = bankDetails.accName;
    
    document.getElementById('step-payment').style.display = 'block';
    document.getElementById('step-success').style.display = 'none';
    
    if (modal) modal.classList.add('active');
    toggleCart();
}

function closeCheckoutModal() {
    const modal = document.getElementById('checkoutModal');
    if (modal) modal.classList.remove('active');
}

function handleProofPreview(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            tempProofImage = e.target.result;
            document.getElementById('proofPreview').src = tempProofImage;
            document.getElementById('proofPreview').style.display = 'block';
            document.getElementById('uploadText').innerText = "Image uploaded!";
        };
        reader.readAsDataURL(file);
    }
}

function submitOrder() {
    if (!tempProofImage) {
        showToast("Please upload payment proof", "error");
        return;
    }

    const total = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const orderData = {
        id: 'ORD-' + Math.random().toString(36).substr(2, 6).toUpperCase(),
        userId: currentUser.email,
        userName: currentUser.name,
        amount: total,
        proof: tempProofImage,
        status: 'Pending',
        time: new Date().toLocaleString()
    };

    orders.push(orderData);
    localStorage.setItem('orders', JSON.stringify(orders));
    
    // Log Activity
    logActivity(`New order ${orderData.id} submitted for ₦${total.toLocaleString()}`, 'info');

    // Reset UI
    cart = [];
    saveCart();
    updateCartUI();
    tempProofImage = null;
    document.getElementById('proofPreview').style.display = 'none';
    document.getElementById('uploadText').innerText = "Click to upload image";

    // Show Success Step
    document.getElementById('step-payment').style.display = 'none';
    document.getElementById('step-success').style.display = 'block';
    
    renderOrders();
    updateDashboardStats();
}

function renderOrders() {
    const list = document.getElementById('admin-order-list');
    const orderCount = document.getElementById('orderCount');
    if (!list) return;

    list.innerHTML = '';
    const pendingOrders = orders.filter(o => o.status === 'Pending').length;
    if (orderCount) orderCount.innerText = pendingOrders;

    orders.forEach(order => {
        list.innerHTML += `
            <tr>
                <td><code>${order.id}</code></td>
                <td><strong>${order.userName}</strong></td>
                <td>₦${order.amount.toLocaleString()}</td>
                <td><img src="${order.proof}" class="proof-img-thumb" onclick="window.open(this.src)"></td>
                <td><span class="status-badge" style="background: ${order.status === 'Confirmed' ? 'rgba(46,204,113,0.1)' : 'rgba(230,126,34,0.1)'}; color: ${order.status === 'Confirmed' ? '#2ecc71' : '#e67e22'}">${order.status}</span></td>
                <td>
                    ${order.status === 'Pending' ? `<button class="btn-primary" style="padding: 5px 10px; font-size: 0.8rem;" onclick="confirmOrder('${order.id}')">Confirm</button>` : '<i class="fas fa-check-double" style="color: #2ecc71"></i>'}
                </td>
            </tr>
        `;
    });
}

function confirmOrder(id) {
    const order = orders.find(o => o.id === id);
    if (order) {
        order.status = 'Confirmed';
        
        // Update user total spent
        const user = users.find(u => u.id === order.userId);
        if (user) {
            user.status = 'Customer';
            user.orders += 1;
            user.totalSpent += order.amount;
        }

        localStorage.setItem('orders', JSON.stringify(orders));
        localStorage.setItem('users', JSON.stringify(users));
        
        logActivity(`Order ${id} confirmed by Admin`, 'info');
        showToast(`Order ${id} confirmed!`);
        renderOrders();
        updateDashboardStats();
    }
}

// SETTINGS LOGIC
function saveBankDetails(event) {
    event.preventDefault();
    bankDetails = {
        name: document.getElementById('bankName').value,
        accNumber: document.getElementById('accNumber').value,
        accName: document.getElementById('accName').value
    };
    localStorage.setItem('bankDetails', JSON.stringify(bankDetails));
    showToast("Bank details updated successfully!");
    logActivity("Admin updated bank account details", 'info');
}

// OTHER FUNCTIONS
async function fetchApiCakes() {
    try {
        const response = await fetch('https://www.themealdb.com/api/json/v1/1/search.php?s=cake');
        const data = await response.json();
        if (data.meals) {
            apiCakes = data.meals.map(meal => ({
                id: 'api-' + meal.idMeal,
                name: meal.strMeal,
                price: Math.floor(Math.random() * (10000 - 5000) + 5000) * 5, 
                image: meal.strMealThumb,
                description: "Handcrafted dessert featured in our global collection. Pure delight in every bite."
            }));
        }
        updateAllCakes();
    } catch (error) {
        console.error("Error fetching API cakes:", error);
        updateAllCakes();
    }
}

function updateAllCakes() {
    const query = document.getElementById('cakeSearch') ? document.getElementById('cakeSearch').value.toLowerCase() : '';
    filteredCakes = [...localCakes, ...apiCakes].filter(cake => 
        cake.name.toLowerCase().includes(query) || 
        cake.description.toLowerCase().includes(query)
    );
    renderCustomerCakes();
    renderAdminCakes();
    renderChatUI();
    renderUsers();
    renderOrders();
    updateDashboardStats();
    renderActivities();
    updateCartUI();
    initScrollAnimations();
}

function renderCustomerCakes() {
    const grid = document.getElementById('customer-cake-grid');
    if (!grid) return;
    grid.innerHTML = '';
    if (filteredCakes.length === 0) {
        grid.innerHTML = '<p class="no-results">No cakes found matching your search.</p>';
        return;
    }
    filteredCakes.forEach(cake => {
        grid.innerHTML += `
            <div class="cake-card animate-on-scroll">
                <img src="${cake.image}" alt="${cake.name}" class="cake-image" onerror="this.src='https://via.placeholder.com/300x300?text=Cake'">
                <div class="cake-info">
                    <h3 class="cake-title">${cake.name}</h3>
                    <p class="cake-desc">${cake.description}</p>
                    <div class="cake-bottom">
                        <span class="cake-price">₦${cake.price.toLocaleString()}</span>
                        <button class="btn-primary" onclick="addToCart('${cake.id}')">Add to Cart</button>
                    </div>
                </div>
            </div>
        `;
    });
}

function renderAdminCakes() {
    const list = document.getElementById('admin-cake-list');
    if (!list) return;
    list.innerHTML = '';
    localCakes.forEach(cake => {
        list.innerHTML += `
            <tr>
                <td><img src="${cake.image}" alt="${cake.name}" onerror="this.src='https://via.placeholder.com/60x60?text=Cake'"></td>
                <td><strong>${cake.name}</strong></td>
                <td>₦${cake.price.toLocaleString()}</td>
                <td><span class="status-badge">Available</span></td>
                <td>
                    <div class="action-btns">
                        <button class="btn-icon" onclick="editCake(${cake.id})"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon delete" onclick="deleteCake(${cake.id})"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>
        `;
    });
}

function renderUsers() {
    const list = document.getElementById('admin-user-list');
    if (!list) return;
    list.innerHTML = '';
    users.forEach(user => {
        list.innerHTML += `
            <tr>
                <td><strong>${user.name}</strong><br><small>${user.id}</small></td>
                <td><span class="status-badge" style="background: ${user.status === 'Customer' ? 'rgba(46,204,113,0.1)' : 'rgba(255,255,255,0.05)'}; color: ${user.status === 'Customer' ? '#2ecc71' : 'var(--text-secondary)'}">${user.status}</span></td>
                <td>${user.lastVisit}</td>
                <td>₦${user.totalSpent.toLocaleString()}</td>
                <td>
                    <button class="btn-icon" onclick="switchChat('${user.id}'); switchAdminTab('messages')"><i class="fas fa-comment"></i></button>
                </td>
            </tr>
        `;
    });
}

function updateDashboardStats() {
    const revEl = document.getElementById('stat-revenue');
    const visEl = document.getElementById('stat-visitors');
    const ordEl = document.getElementById('stat-orders');
    if (!revEl) return;
    const totalRevenue = users.reduce((acc, u) => acc + u.totalSpent, 0);
    const totalOrders = orders.length;
    revEl.innerText = `₦${totalRevenue.toLocaleString()}`;
    visEl.innerText = users.length;
    ordEl.innerText = totalOrders;
}

function searchCakes() { updateAllCakes(); }
function toggleCart() {
    const cartSidebar = document.getElementById('cartSidebar');
    if (cartSidebar) cartSidebar.classList.toggle('active');
}

function addToCart(id) {
    if (!currentUser) {
        showToast("Please login to start shopping!", "error");
        openAuthModal();
        return;
    }
    const cake = [...localCakes, ...apiCakes].find(c => c.id == id);
    if (!cake) return;
    const existingItem = cart.find(item => item.id == id);
    if (existingItem) {
        existingItem.qty++;
    } else {
        cart.push({ ...cake, qty: 1 });
    }
    saveCart();
    updateCartUI();
    showToast(`${cake.name} added to cart!`);
    if (!document.getElementById('cartSidebar').classList.contains('active')) {
        toggleCart();
    }
}

function removeFromCart(id) {
    const item = cart.find(i => i.id == id);
    cart = cart.filter(item => item.id != id);
    saveCart();
    updateCartUI();
    if (item) showToast(`${item.name} removed from cart.`, 'error');
}

function changeQty(id, delta) {
    const item = cart.find(i => i.id == id);
    if (item) {
        item.qty += delta;
        if (item.qty <= 0) {
            removeFromCart(id);
        } else {
            saveCart();
            updateCartUI();
        }
    }
}

function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); }

function updateCartUI() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');
    if (!cartItemsContainer) return;
    cartItemsContainer.innerHTML = '';
    let total = 0;
    let count = 0;
    cart.forEach(item => {
        total += item.price * item.qty;
        count += item.qty;
        cartItemsContainer.innerHTML += `
            <div class="cart-item">
                <img src="${item.image}" alt="${item.name}">
                <div class="cart-item-info">
                    <h4>${item.name}</h4>
                    <span class="cart-item-price">₦${item.price.toLocaleString()}</span>
                    <div class="cart-item-controls">
                        <button class="qty-btn" onclick="changeQty('${item.id}', -1)">-</button>
                        <span>${item.qty}</span>
                        <button class="qty-btn" onclick="changeQty('${item.id}', 1)">+</button>
                        <button class="btn-icon delete" style="margin-left: auto" onclick="removeFromCart('${item.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    if (cartCount) cartCount.innerText = count;
    if (cartTotal) cartTotal.innerText = `₦${total.toLocaleString()}`;
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p style="text-align: center; color: var(--text-secondary); margin-top: 40px;">Your cart is empty</p>';
    }
}

// CHAT SYSTEM
function toggleContactPopup() {
    const popup = document.getElementById('contactPopup');
    if (popup) {
        popup.classList.toggle('active');
        if (popup.classList.contains('active')) renderChatUI();
    }
}

function handleContactSubmit(event) {
    event.preventDefault();
    const msgInput = document.getElementById('contactMsg');
    const msg = msgInput.value;
    const newMsg = {
        id: Date.now(),
        userId: getUserId(),
        userName: currentUser ? currentUser.name : "Guest",
        sender: 'user',
        text: msg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    messages.push(newMsg);
    localStorage.setItem('messages', JSON.stringify(messages));
    logActivity(`New message from ${newMsg.userName}`, 'info');
    renderChatUI();
    msgInput.value = '';
    const history = document.getElementById('userChatHistory');
    if (history) history.scrollTop = history.scrollHeight;
}

function handleAdminReply(event) {
    event.preventDefault();
    const replyInput = document.getElementById('adminReplyMsg');
    const msg = replyInput.value;
    if (!activeChatUserId) return;
    const newMsg = {
        id: Date.now(),
        userId: activeChatUserId,
        sender: 'admin',
        text: msg,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    messages.push(newMsg);
    localStorage.setItem('messages', JSON.stringify(messages));
    renderChatUI();
    replyInput.value = '';
    const history = document.getElementById('admin-chat-history');
    if (history) history.scrollTop = history.scrollHeight;
}

function renderChatUI() {
    const userHistory = document.getElementById('userChatHistory');
    if (userHistory) {
        const userMessages = messages.filter(m => m.userId === getUserId());
        userHistory.innerHTML = '<div class="chat-bubble admin">Hello! How can we help you today?</div>';
        userMessages.forEach(msg => {
            userHistory.innerHTML += `<div class="chat-bubble ${msg.sender}">${msg.text}<span class="chat-time">${msg.time}</span></div>`;
        });
        userHistory.scrollTop = userHistory.scrollHeight;
    }
    const chatSidebarList = document.querySelector('.admin-chat-container .user-list');
    const msgCount = document.getElementById('msgCount');
    if (chatSidebarList && window.location.pathname.includes('admin.html')) {
        const conversations = {};
        messages.forEach(m => {
            if (!conversations[m.userId]) {
                conversations[m.userId] = { userId: m.userId, userName: m.userName || "Customer", lastMsg: m.text, time: m.time };
            } else {
                conversations[m.userId].lastMsg = m.text;
                conversations[m.userId].time = m.time;
            }
        });
        chatSidebarList.innerHTML = '';
        Object.values(conversations).forEach(conv => {
            chatSidebarList.innerHTML += `
                <div class="user-item ${activeChatUserId === conv.userId ? 'active' : ''}" onclick="switchChat('${conv.userId}')">
                    <div class="user-avatar">${conv.userName.charAt(0)}</div>
                    <div class="user-info"><h5>${conv.userName}</h5><p>${conv.lastMsg}</p></div>
                </div>`;
        });
        if (msgCount) msgCount.innerText = Object.keys(conversations).length;
        if (activeChatUserId) {
            const history = document.getElementById('admin-chat-history');
            if (history) {
                const activeMessages = messages.filter(m => m.userId === activeChatUserId);
                history.innerHTML = '';
                activeMessages.forEach(msg => {
                    history.innerHTML += `<div class="chat-bubble ${msg.sender}">${msg.text}<span class="chat-time">${msg.time}</span></div>`;
                });
                history.scrollTop = history.scrollHeight;
            }
        }
    }
}

function switchChat(userId) {
    activeChatUserId = userId;
    const chatView = document.getElementById('active-chat');
    const noChatView = document.getElementById('no-chat-selected');
    if (chatView && noChatView) {
        noChatView.style.display = 'none';
        chatView.style.display = 'flex';
        const user = users.find(u => u.id === userId);
        document.getElementById('active-user-name').innerText = user ? user.name : "Customer";
        document.getElementById('active-user-avatar').innerText = (user ? user.name : "C").charAt(0);
    }
    renderChatUI();
}

function switchAdminTab(tabName) {
    document.querySelectorAll('.sidebar-nav li').forEach(li => li.classList.remove('active'));
    const nav = document.getElementById(`nav-${tabName}`);
    if (nav) nav.classList.add('active');
    const views = ['dashboard', 'products', 'users', 'messages', 'orders', 'settings'];
    views.forEach(v => {
        const el = document.getElementById(`view-${v}`);
        if (el) el.style.display = tabName === v ? 'block' : 'none';
    });
    if (tabName === 'messages') renderChatUI();
    if (tabName === 'users') renderUsers();
    if (tabName === 'orders') renderOrders();
    if (tabName === 'dashboard') { updateDashboardStats(); renderActivities(); }
    if (tabName === 'settings') {
        document.getElementById('bankName').value = bankDetails.name;
        document.getElementById('accNumber').value = bankDetails.accNumber;
        document.getElementById('accName').value = bankDetails.accName;
    }
}

// ADMIN CAKE MODAL
const modal = document.getElementById('cakeModal');
const form = document.getElementById('cakeForm');
function openAddModal() {
    document.getElementById('modalTitle').innerText = 'Add New Cake';
    if (form) form.reset();
    document.getElementById('cakeId').value = '';
    if (modal) modal.classList.add('active');
}
function closeModal() { if (modal) modal.classList.remove('active'); }
function editCake(id) {
    const cake = localCakes.find(c => c.id === id);
    if (!cake) return;
    document.getElementById('modalTitle').innerText = 'Edit Cake';
    document.getElementById('cakeId').value = cake.id;
    document.getElementById('cakeName').value = cake.name;
    document.getElementById('cakePrice').value = cake.price;
    document.getElementById('cakeImage').value = cake.image;
    document.getElementById('cakeDesc').value = cake.description;
    if (modal) modal.classList.add('active');
}
function deleteCake(id) {
    showConfirmModal('Delete Cake', 'Are you sure?', () => {
        localCakes = localCakes.filter(c => c.id !== id);
        saveAndRender();
        showToast("Cake deleted.", 'error');
        logActivity(`Cake deleted: ${id}`, 'info');
    });
}
if (form) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = document.getElementById('cakeId').value;
        const cakeData = {
            id: id ? parseInt(id) : Date.now(),
            name: document.getElementById('cakeName').value,
            price: parseFloat(document.getElementById('cakePrice').value),
            image: document.getElementById('cakeImage').value,
            description: document.getElementById('cakeDesc').value
        };
        if (id) {
            const index = localCakes.findIndex(c => c.id === parseInt(id));
            if (index !== -1) localCakes[index] = cakeData;
            showToast("Cake updated!");
        } else {
            localCakes.push(cakeData);
            showToast("Cake added!");
        }
        saveAndRender();
        closeModal();
    });
}
function saveAndRender() { localStorage.setItem('cakes', JSON.stringify(localCakes)); updateAllCakes(); }

function toggleMenu() {
    const navLinks = document.getElementById('navLinks');
    if (navLinks) navLinks.classList.toggle('active');
}
function toggleSidebar() {
    const sidebar = document.getElementById('adminSidebar');
    if (sidebar) sidebar.classList.toggle('active');
}

function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { 
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                
                // If it's the stats section, animate numbers
                if (entry.target.classList.contains('stats-section')) {
                    animateStats();
                }
            } 
        });
    }, { threshold: 0.1 });
    
    document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
}

function animateStats() {
    const stats = document.querySelectorAll('.stat-number');
    stats.forEach(stat => {
        const target = +stat.getAttribute('data-target');
        const count = +stat.innerText;
        const increment = target / 100;
        
        if (count < target) {
            const updateCount = () => {
                const currentCount = +stat.innerText;
                if (currentCount < target) {
                    stat.innerText = Math.ceil(currentCount + increment);
                    setTimeout(updateCount, 20);
                } else {
                    stat.innerText = target.toLocaleString() + (target > 100 ? '+' : '');
                }
            };
            updateCount();
        }
    });
}

window.addEventListener('storage', (e) => {
    if (e.key === 'messages') { messages = JSON.parse(e.newValue); renderChatUI(); }
    if (e.key === 'users') { users = JSON.parse(e.newValue); renderUsers(); updateDashboardStats(); }
    if (e.key === 'orders') { orders = JSON.parse(e.newValue); renderOrders(); updateDashboardStats(); }
    if (e.key === 'bankDetails') { bankDetails = JSON.parse(e.newValue); }
    if (e.key === 'cakes') { localCakes = JSON.parse(e.newValue); updateAllCakes(); }
});

document.addEventListener('DOMContentLoaded', () => {
    fetchApiCakes(); 
    trackVisit(); 
    updateAuthUI(); 
    renderActivities();

    // Smooth Scroll for all internal links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            
            e.preventDefault();
            const target = document.querySelector(href);
            
            if (target) {
                // Close mobile menu if open
                const navLinks = document.getElementById('navLinks');
                if (navLinks && navLinks.classList.contains('active')) {
                    navLinks.classList.remove('active');
                }

                window.scrollTo({
                    top: target.offsetTop - 80, // Offset for sticky header
                    behavior: 'smooth'
                });
            }
        });
    });
});
