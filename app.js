// Frontend Application Logic for KU Bookstore Trade App

// 1. STATE MANAGEMENT
let currentUser = null;
let database = { users: [], books: [], chats: [] };
let activeChatId = null;
let currentView = 'home-view';
let chatPollingInterval = null;
let currentSort = 'latest'; // 'latest', 'price-asc', 'price-desc'

// DOM Elements
const toastContainer = document.getElementById('toast-container');
const loadingScreen = document.getElementById('loading-screen');
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');

// Auth elements
const loginPanel = document.getElementById('login-panel');
const signupPanel = document.getElementById('signup-panel');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');

// Sidebar profile info
const userDisplayId = document.getElementById('user-display-id');
const userDisplayDept = document.getElementById('user-display-dept');
const logoutBtn = document.getElementById('logout-btn');

// View panels
const menuItems = document.querySelectorAll('.menu-item');
const viewPanels = document.querySelectorAll('.view-panel');

// Filters & Grid
const filterSearch = document.getElementById('filter-search');
const filterDept = document.getElementById('filter-dept');
const filterPriceMin = document.getElementById('filter-price-min');
const filterPriceMax = document.getElementById('filter-price-max');
const sortLatest = document.getElementById('sort-latest');
const sortPriceAsc = document.getElementById('sort-price-asc');
const sortPriceDesc = document.getElementById('sort-price-desc');
const booksGrid = document.getElementById('books-grid');

// Sell Book Form
const sellForm = document.getElementById('sell-form');
const sellTitle = document.getElementById('sell-title');
const sellDept = document.getElementById('sell-dept');
const sellPrice = document.getElementById('sell-price');
const sellImageInput = document.getElementById('sell-image');
const imageUploadBox = document.getElementById('image-upload-box');
const imagePreview = document.getElementById('image-preview');
const btnRemoveImage = document.getElementById('btn-remove-image');
let base64BookImage = ''; // Store base64 image data

// Chat elements
const chatRoomsList = document.getElementById('chat-rooms-list');
const chatWindowPlaceholder = document.getElementById('chat-window-placeholder');
const chatWindowActive = document.getElementById('chat-window-active');
const chatHeaderBookImg = document.getElementById('chat-header-book-img');
const chatHeaderBookTitle = document.getElementById('chat-header-book-title');
const chatHeaderBookPrice = document.getElementById('chat-header-book-price');
const chatHeaderOpponentId = document.getElementById('chat-header-opponent-id');
const btnCompleteTrade = document.getElementById('btn-complete-trade');
const chatSoldBadge = document.getElementById('chat-sold-badge');
const chatMessagesLog = document.getElementById('chat-messages-log');
const chatInputForm = document.getElementById('chat-input-form');
const chatMessageInput = document.getElementById('chat-message-input');
const chatBadge = document.getElementById('chat-badge');

// My Page elements
const mypageUserId = document.getElementById('mypage-user-id');
const mypageUserDept = document.getElementById('mypage-user-dept');
const profileEditForm = document.getElementById('profile-edit-form');
const editDepartment = document.getElementById('edit-department');
const editPassword = document.getElementById('edit-password');
const mypageTabBtns = document.querySelectorAll('.mypage-tab-btn');
const mypageTabPanels = document.querySelectorAll('.mypage-tab-panel');
const myBooksList = document.getElementById('my-books-list');
const soldBooksList = document.getElementById('sold-books-list');
const purchasedBooksList = document.getElementById('purchased-books-list');

// 2. HELPER FUNCTIONS
// Show notifications
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'error') iconClass = 'fa-circle-exclamation';
  
  toast.innerHTML = `
    <i class="fa-solid ${iconClass} toast-icon"></i>
    <div class="toast-content">${message}</div>
  `;
  
  toastContainer.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}

// Show/Hide loading screen
function toggleLoading(show) {
  if (show) loadingScreen.classList.remove('hidden');
  else loadingScreen.classList.add('hidden');
}

// Format numbers to KRW currency
function formatCurrency(amount) {
  return new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW' }).format(amount).replace('₩', '') + '원';
}

// Format Date string
function formatDate(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  
  // If today, show time. Else, show date.
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

// 3. DATABASE ACCESS
async function syncDatabase() {
  try {
    database = await window.api.readDB();
  } catch (err) {
    console.error('Failed to sync DB', err);
    showToast('데이터베이스 동기화 실패', 'error');
  }
}

async function writeDatabase() {
  try {
    await window.api.writeDB(database);
  } catch (err) {
    console.error('Failed to write DB', err);
    showToast('데이터 저장 실패', 'error');
  }
}

// 4. AUTHENTICATION & LOGIN/SIGNUP PANELS
window.showSignupPanel = function(e) {
  if (e) e.preventDefault();
  console.log('showSignupPanel called');
  loginPanel.classList.add('hidden');
  signupPanel.classList.remove('hidden');
};

window.showLoginPanel = function(e) {
  if (e) e.preventDefault();
  console.log('showLoginPanel called');
  signupPanel.classList.add('hidden');
  loginPanel.classList.remove('hidden');
};


// Signup Submit
signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const studentId = document.getElementById('signup-student-id').value.trim();
  const password = document.getElementById('signup-password').value;
  const department = document.getElementById('signup-department').value;

  if (studentId.length !== 10 || isNaN(studentId)) {
    showToast('학번은 10자리 숫자여야 합니다.', 'error');
    return;
  }

  toggleLoading(true);
  await syncDatabase();

  const userExists = database.users.some(u => u.studentId === studentId);
  if (userExists) {
    toggleLoading(false);
    showToast('이미 존재하는 학번입니다.', 'error');
    return;
  }

  const newUser = {
    studentId,
    password, // note: in school project, raw text or simple hash is fine
    department,
    joinedAt: new Date().toISOString()
  };

  database.users.push(newUser);
  await writeDatabase();
  toggleLoading(false);

  showToast('회원가입이 완료되었습니다! 로그인해 주세요.', 'success');
  signupForm.reset();
  signupPanel.classList.add('hidden');
  loginPanel.classList.remove('hidden');
});

// Login Submit
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const studentId = document.getElementById('login-student-id').value.trim();
  const password = document.getElementById('login-password').value;

  toggleLoading(true);
  await syncDatabase();

  const user = database.users.find(u => u.studentId === studentId && u.password === password);
  
  toggleLoading(false);
  if (user) {
    loginUser(user);
    showToast(`${studentId} 학우님, 환영합니다!`, 'success');
  } else {
    showToast('학번 또는 비밀번호가 올바르지 않습니다.', 'error');
  }
});

function loginUser(user) {
  currentUser = user;
  localStorage.setItem('ku_user', JSON.stringify(user));
  
  // Set UI profiles
  userDisplayId.textContent = user.studentId;
  userDisplayDept.textContent = user.department;
  
  mypageUserId.textContent = user.studentId;
  mypageUserDept.textContent = `${user.department} 학부생`;
  editDepartment.value = user.department;

  // Show Main App
  authContainer.classList.add('hidden');
  appContainer.classList.remove('hidden');
  
  // Render Feed
  renderBooksFeed();
  startChatPolling();
  updateUnreadChatBadge();
}

// Logout
logoutBtn.addEventListener('click', () => {
  currentUser = null;
  localStorage.removeItem('ku_user');
  stopChatPolling();
  
  appContainer.classList.add('hidden');
  authContainer.classList.remove('hidden');
  loginForm.reset();
  
  showToast('로그아웃 되었습니다.', 'info');
});

// Restore login state on app startup
async function initApp() {
  toggleLoading(true);
  await syncDatabase();
  
  const savedUser = localStorage.getItem('ku_user');
  if (savedUser) {
    try {
      const parsed = JSON.parse(savedUser);
      // Validate saved user credentials from database
      const dbUser = database.users.find(u => u.studentId === parsed.studentId && u.password === parsed.password);
      if (dbUser) {
        loginUser(dbUser);
      } else {
        localStorage.removeItem('ku_user');
      }
    } catch (e) {
      localStorage.removeItem('ku_user');
    }
  }
  toggleLoading(false);
}

// 5. VIEW NAVIGATION
menuItems.forEach(item => {
  item.addEventListener('click', (e) => {
    e.preventDefault();
    const viewName = item.getAttribute('data-view');
    switchView(viewName);
  });
});

window.switchView = function(viewName) {
  currentView = viewName;
  
  // Update menu active states
  menuItems.forEach(item => {
    if (item.getAttribute('data-view') === viewName) {
      item.classList.add('active');
    } else {
      item.classList.remove('active');
    }
  });

  // Toggle visible panels
  viewPanels.forEach(panel => {
    if (panel.id === viewName) {
      panel.classList.add('active');
    } else {
      panel.classList.remove('active');
    }
  });

  // Specific panel updates
  if (viewName === 'home-view') {
    renderBooksFeed();
  } else if (viewName === 'chats-view') {
    renderChatRooms();
    if (activeChatId) {
      renderActiveChat();
    }
  } else if (viewName === 'mypage-view') {
    renderMyPage();
  }
};


// 6. BOOK FEED: RENDER, FILTER, SORT, INQUIRY
// Filter input events
[filterSearch, filterDept, filterPriceMin, filterPriceMax].forEach(element => {
  element.addEventListener('input', renderBooksFeed);
});

// Sort button actions
sortLatest.addEventListener('click', () => {
  setActiveSort(sortLatest, 'latest');
});
sortPriceAsc.addEventListener('click', () => {
  setActiveSort(sortPriceAsc, 'price-asc');
});
sortPriceDesc.addEventListener('click', () => {
  setActiveSort(sortPriceDesc, 'price-desc');
});

function setActiveSort(buttonElement, sortType) {
  document.querySelectorAll('.btn-sort').forEach(btn => btn.classList.remove('active'));
  buttonElement.classList.add('active');
  currentSort = sortType;
  renderBooksFeed();
}

async function renderBooksFeed() {
  await syncDatabase();
  const searchVal = filterSearch.value.toLowerCase().trim();
  const deptVal = filterDept.value;
  const minPrice = parseInt(filterPriceMin.value) || 0;
  const maxPrice = parseInt(filterPriceMax.value) || Infinity;

  // Filter books
  let filtered = database.books.filter(book => {
    const matchesSearch = book.title.toLowerCase().includes(searchVal);
    const matchesDept = deptVal === 'all' || book.department === deptVal;
    const matchesPrice = book.price >= minPrice && book.price <= maxPrice;
    return matchesSearch && matchesDept && matchesPrice;
  });

  // Sort books
  if (currentSort === 'latest') {
    filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  } else if (currentSort === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (currentSort === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  }

  // Generate HTML
  if (filtered.length === 0) {
    booksGrid.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-book-open"></i>
        <p>조건에 부합하는 도서 게시글이 없습니다.</p>
      </div>
    `;
    return;
  }

  booksGrid.innerHTML = filtered.map(book => {
    const isSeller = book.sellerId === currentUser.studentId;
    const isSold = book.status === 'sold';
    
    // Image element or placeholder
    const imageTag = book.image 
      ? `<img src="${book.image}" alt="${book.title}">`
      : `<div class="book-placeholder-img">
           <i class="fa-solid fa-book"></i>
           <span>사진 없음</span>
         </div>`;

    // Action button depends on ownership
    let actionBtn = '';
    if (isSold) {
      actionBtn = `<button class="btn btn-disabled btn-block" disabled><i class="fa-solid fa-ban"></i> 거래 종료</button>`;
    } else if (isSeller) {
      actionBtn = `<button class="btn btn-accent btn-block" onclick="switchView('mypage-view')"><i class="fa-solid fa-user-gear"></i> 내 도서 관리</button>`;
    } else {
      actionBtn = `<button class="btn btn-primary btn-block" onclick="startInquiry('${book.id}')"><i class="fa-regular fa-comments"></i> 판매자 문의하기</button>`;
    }

    return `
      <div class="book-card" data-id="${book.id}">
        <div class="book-image-wrap">
          ${imageTag}
          <span class="condition-badge state-${book.condition}">상태: ${book.condition}</span>
          <span class="dept-badge">${book.department}</span>
          ${isSold ? `<div class="sold-overlay"><span class="sold-label">판매 완료</span></div>` : ''}
        </div>
        <div class="book-details">
          <h3 class="book-card-title">${escapeHTML(book.title)}</h3>
          <p class="book-card-price">${formatCurrency(book.price)}</p>
          <div class="book-card-meta">
            <span class="book-card-seller"><i class="fa-regular fa-user"></i> ${book.sellerId.substring(0, 4)}***</span>
            <span class="book-card-date">${formatDate(book.createdAt)}</span>
          </div>
        </div>
        <div class="book-card-actions">
          ${actionBtn}
        </div>
      </div>
    `;
  }).join('');
}

// Start communication from buyer click
window.startInquiry = async function(bookId) {
  toggleLoading(true);
  await syncDatabase();
  
  const book = database.books.find(b => b.id === bookId);
  if (!book) {
    toggleLoading(false);
    showToast('존재하지 않는 도서입니다.', 'error');
    return;
  }

  if (book.sellerId === currentUser.studentId) {
    toggleLoading(false);
    showToast('본인이 올린 책은 구매 문의를 할 수 없습니다.', 'error');
    return;
  }

  // Check if chat room already exists
  let chat = database.chats.find(c => c.bookId === bookId && c.buyerId === currentUser.studentId);
  
  if (!chat) {
    // Create new chat room
    chat = {
      id: 'chat_' + Date.now(),
      bookId: book.id,
      buyerId: currentUser.studentId,
      sellerId: book.sellerId,
      messages: [
        {
          senderId: 'system',
          content: `거래 문의 대화가 시작되었습니다. 교재: ${book.title} (판매 가격: ${formatCurrency(book.price)})`,
          timestamp: new Date().toISOString()
        }
      ]
    };
    database.chats.push(chat);
    await writeDatabase();
  }

  activeChatId = chat.id;
  toggleLoading(false);
  
  // Transition to chats view
  switchView('chats-view');
};

// 7. BOOK REGISTRATION (SELL)
// Handle image select upload & base64 conversion
imageUploadBox.addEventListener('click', () => sellImageInput.click());

sellImageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    showToast('이미지 파일만 선택해 주세요.', 'error');
    return;
  }

  // Limit size to 4MB to prevent oversized DB JSON file
  if (file.size > 4 * 1024 * 1024) {
    showToast('이미지 크기는 4MB 이하여야 합니다.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    base64BookImage = event.target.result;
    imagePreview.src = base64BookImage;
    imagePreview.classList.remove('hidden');
    btnRemoveImage.classList.remove('hidden');
    document.querySelector('.upload-placeholder').classList.add('hidden');
  };
  reader.readAsDataURL(file);
});

btnRemoveImage.addEventListener('click', (e) => {
  e.stopPropagation(); // prevent opening file explorer
  base64BookImage = '';
  sellImageInput.value = '';
  imagePreview.src = '';
  imagePreview.classList.add('hidden');
  btnRemoveImage.classList.add('hidden');
  document.querySelector('.upload-placeholder').classList.remove('hidden');
});

// Form Submit
sellForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const title = sellTitle.value.trim();
  const dept = sellDept.value;
  const price = parseInt(sellPrice.value);
  const condition = document.querySelector('input[name="sell-condition"]:checked').value;

  if (!title || !dept || isNaN(price) || price < 0) {
    showToast('입력란을 올바르게 채워주세요.', 'error');
    return;
  }

  toggleLoading(true);
  await syncDatabase();

  const newBook = {
    id: 'book_' + Date.now(),
    title,
    department: dept,
    price,
    condition,
    image: base64BookImage || null,
    sellerId: currentUser.studentId,
    status: 'available', // 'available' | 'sold'
    createdAt: new Date().toISOString(),
    buyerId: null // will be populated on trade complete
  };

  database.books.push(newBook);
  await writeDatabase();
  toggleLoading(false);

  showToast('전공도서가 정상적으로 등록되었습니다!', 'success');
  
  // Clear Form
  sellForm.reset();
  base64BookImage = '';
  imagePreview.src = '';
  imagePreview.classList.add('hidden');
  btnRemoveImage.classList.add('hidden');
  document.querySelector('.upload-placeholder').classList.remove('hidden');

  // Go to feed
  switchView('home-view');
});

// 8. CHAT ROOMS MANAGEMENT
function renderChatRooms() {
  // Filter chats matching currentUser
  const myChats = database.chats.filter(c => c.buyerId === currentUser.studentId || c.sellerId === currentUser.studentId);
  
  if (myChats.length === 0) {
    chatRoomsList.innerHTML = `
      <div class="chat-empty-state">
        <p>진행 중인 채팅방이 없습니다.</p>
      </div>
    `;
    return;
  }

  // Sort chats by last message time
  myChats.sort((a, b) => {
    const aTime = a.messages.length > 0 ? new Date(a.messages[a.messages.length - 1].timestamp) : 0;
    const bTime = b.messages.length > 0 ? new Date(b.messages[b.messages.length - 1].timestamp) : 0;
    return bTime - aTime;
  });

  chatRoomsList.innerHTML = myChats.map(chat => {
    const book = database.books.find(b => b.id === chat.bookId);
    if (!book) return ''; // Skip if book deleted

    const isSeller = chat.sellerId === currentUser.studentId;
    const opponentId = isSeller ? chat.buyerId : chat.sellerId;
    
    const lastMsg = chat.messages.length > 0 ? chat.messages[chat.messages.length - 1] : { content: '대화 없음', timestamp: '' };
    const lastMsgTime = lastMsg.timestamp ? formatDate(lastMsg.timestamp) : '';
    
    const isActive = chat.id === activeChatId ? 'active' : '';

    const imgTag = book.image 
      ? `<img class="chat-room-img" src="${book.image}" alt="Book">`
      : `<div class="chat-room-img" style="background:#e2e8f0; display:flex; align-items:center; justify-content:center; color:#718096;"><i class="fa-solid fa-book"></i></div>`;

    return `
      <div class="chat-room-item ${isActive}" onclick="selectChatRoom('${chat.id}')">
        ${imgTag}
        <div class="chat-room-info">
          <div class="chat-room-top">
            <span class="chat-room-title">${escapeHTML(book.title)}</span>
            <span class="chat-room-time">${lastMsgTime}</span>
          </div>
          <p class="chat-room-msg">${escapeHTML(lastMsg.content)}</p>
          <span class="chat-room-partner"><i class="fa-regular fa-user"></i> ${opponentId}</span>
        </div>
      </div>
    `;
  }).join('');
}

window.selectChatRoom = function(chatId) {
  activeChatId = chatId;
  renderChatRooms();
  renderActiveChat();
};

function renderActiveChat() {
  const chat = database.chats.find(c => c.id === activeChatId);
  if (!chat) {
    chatWindowActive.classList.add('hidden');
    chatWindowPlaceholder.classList.remove('hidden');
    return;
  }

  const book = database.books.find(b => b.id === chat.bookId);
  if (!book) {
    chatWindowActive.classList.add('hidden');
    chatWindowPlaceholder.classList.remove('hidden');
    activeChatId = null;
    return;
  }

  // Setup UI components
  chatWindowPlaceholder.classList.add('hidden');
  chatWindowActive.classList.remove('hidden');

  // Book header info
  if (book.image) {
    chatHeaderBookImg.src = book.image;
    chatHeaderBookImg.classList.remove('hidden');
  } else {
    chatHeaderBookImg.src = ''; // Clear source
    chatHeaderBookImg.classList.add('hidden');
  }
  
  chatHeaderBookTitle.textContent = book.title;
  chatHeaderBookPrice.textContent = formatCurrency(book.price);
  
  const isSeller = book.sellerId === currentUser.studentId;
  const opponentId = isSeller ? chat.buyerId : chat.sellerId;
  chatHeaderOpponentId.textContent = `상대방 학번: ${opponentId}`;

  // Trade Status Control
  if (book.status === 'sold') {
    chatSoldBadge.classList.remove('hidden');
    btnCompleteTrade.classList.add('hidden');
  } else if (isSeller) {
    chatSoldBadge.classList.add('hidden');
    btnCompleteTrade.classList.remove('hidden');
  } else {
    chatSoldBadge.classList.add('hidden');
    btnCompleteTrade.classList.add('hidden');
  }

  // Load Messages
  const scrollAtBottom = isChatScrollAtBottom();
  
  chatMessagesLog.innerHTML = chat.messages.map(msg => {
    if (msg.senderId === 'system') {
      return `
        <div style="text-align: center; margin: 12px 0; font-size: 0.8rem; color: var(--color-text-secondary); background: #edf2f7; padding: 6px 12px; border-radius: 12px; align-self: center;">
          <i class="fa-solid fa-circle-info"></i> ${escapeHTML(msg.content)}
        </div>
      `;
    }
    
    const isMine = msg.senderId === currentUser.studentId;
    const senderDisplay = isMine ? '나' : msg.senderId;
    
    return `
      <div class="message-bubble ${isMine ? 'mine' : 'opponent'}">
        <span class="message-sender">${senderDisplay}</span>
        <div class="message-content">${escapeHTML(msg.content)}</div>
        <span class="message-time">${formatDate(msg.timestamp)}</span>
      </div>
    `;
  }).join('');

  if (scrollAtBottom) {
    scrollChatToBottom();
  }
}

// Chat scroll helper
function isChatScrollAtBottom() {
  const threshold = 150;
  return chatMessagesLog.scrollHeight - chatMessagesLog.scrollTop - chatMessagesLog.clientHeight < threshold;
}

function scrollChatToBottom() {
  chatMessagesLog.scrollTop = chatMessagesLog.scrollHeight;
}

// Send Message
chatInputForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = chatMessageInput.value.trim();
  if (!text || !activeChatId) return;

  await syncDatabase();
  const chat = database.chats.find(c => c.id === activeChatId);
  if (!chat) return;

  const newMsg = {
    senderId: currentUser.studentId,
    content: text,
    timestamp: new Date().toISOString()
  };

  chat.messages.push(newMsg);
  await writeDatabase();

  chatMessageInput.value = '';
  renderActiveChat();
  renderChatRooms();
  scrollChatToBottom();
});

// Transaction complete handler (Seller action)
btnCompleteTrade.addEventListener('click', async () => {
  if (!activeChatId) return;
  
  if (!confirm('정말로 이 학우분과 거래를 완료하셨습니까?\n완료 시 해당 서적이 판매 완료 상태로 전환됩니다.')) {
    return;
  }

  toggleLoading(true);
  await syncDatabase();

  const chat = database.chats.find(c => c.id === activeChatId);
  if (!chat) {
    toggleLoading(false);
    return;
  }

  const book = database.books.find(b => b.id === chat.bookId);
  if (!book) {
    toggleLoading(false);
    return;
  }

  // Mark Book Sold
  book.status = 'sold';
  book.buyerId = chat.buyerId; // The buyer is the partner in this chat room

  // Add system message
  chat.messages.push({
    senderId: 'system',
    content: `거래가 완료되었습니다! 이 서적은 판매 완료 처리되었습니다.`,
    timestamp: new Date().toISOString()
  });

  await writeDatabase();
  toggleLoading(false);

  showToast('전공서적 거래 완료 처리가 완료되었습니다!', 'success');
  renderActiveChat();
  renderChatRooms();
});

// 9. CHAT POLLING (Real-time Simulation)
function startChatPolling() {
  stopChatPolling();
  // Poll message data every 1.5 seconds for instant reactive UX
  chatPollingInterval = setInterval(async () => {
    const isRoomOpen = currentView === 'chats-view' && activeChatId;
    const wasAtBottom = isRoomOpen ? isChatScrollAtBottom() : false;
    
    const oldChatsCount = JSON.stringify(database.chats);
    await syncDatabase();
    
    if (JSON.stringify(database.chats) !== oldChatsCount) {
      // Something changed in database
      if (currentView === 'chats-view') {
        renderChatRooms();
        if (activeChatId) {
          renderActiveChat();
          if (wasAtBottom) scrollChatToBottom();
        }
      }
      updateUnreadChatBadge();
    }
  }, 1500);
}

function stopChatPolling() {
  if (chatPollingInterval) {
    clearInterval(chatPollingInterval);
    chatPollingInterval = null;
  }
}

function updateUnreadChatBadge() {
  // Since we don't have separate "read" state, let's show total active chats or system alert count
  // For school project, showing number of active chats or message count can be mock badge
  const myChats = database.chats.filter(c => c.buyerId === currentUser.studentId || c.sellerId === currentUser.studentId);
  let totalMessages = 0;
  myChats.forEach(c => {
    // Only count messages that are NOT from system
    totalMessages += c.messages.filter(m => m.senderId !== 'system').length;
  });

  if (totalMessages > 0) {
    // Show mock badge (e.g., number of chats)
    chatBadge.textContent = myChats.length;
    chatBadge.classList.remove('hidden');
  } else {
    chatBadge.classList.add('hidden');
  }
}

// 10. MY PAGE & USER SETTINGS
mypageTabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    mypageTabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    const tabId = btn.getAttribute('data-tab');
    mypageTabPanels.forEach(p => {
      if (p.id === tabId) p.classList.add('active');
      else p.classList.remove('active');
    });
  });
});

async function renderMyPage() {
  await syncDatabase();
  
  const myBooks = database.books.filter(b => b.sellerId === currentUser.studentId);
  const mySales = database.books.filter(b => b.sellerId === currentUser.studentId && b.status === 'sold');
  const myPurchases = database.books.filter(b => b.buyerId === currentUser.studentId && b.status === 'sold');

  // Render My Listings
  renderMypageGrid(myBooksList, myBooks, true);
  
  // Render My Sales
  renderMypageGrid(soldBooksList, mySales, false);

  // Render My Purchases
  renderMypageGrid(purchasedBooksList, myPurchases, false);
}

function renderMypageGrid(element, booksArray, allowDelete) {
  if (booksArray.length === 0) {
    element.innerHTML = `
      <div style="grid-column: 1/-1; padding:30px; text-align:center; color: var(--color-text-secondary);">
        내역이 없습니다.
      </div>
    `;
    return;
  }

  element.innerHTML = booksArray.map(book => {
    const imageTag = book.image 
      ? `<img src="${book.image}" alt="${book.title}">`
      : `<div class="book-placeholder-img" style="height:140px;"><i class="fa-solid fa-book"></i></div>`;
      
    const deleteBtn = (allowDelete && book.status !== 'sold')
      ? `<button class="btn btn-sm btn-block" style="background-color:var(--color-danger-bg); color:var(--color-danger); margin-top:8px; border: 1px solid rgba(197, 48, 48, 0.2);" onclick="deleteMyBook('${book.id}')"><i class="fa-solid fa-trash-can"></i> 삭제하기</button>`
      : '';

    const statusBadge = book.status === 'sold'
      ? `<span class="badge badge-accent" style="margin-top:4px;">판매 완료</span>`
      : `<span class="badge" style="background:#cbd5e0; color:#4a5568; margin-top:4px;">판매 중</span>`;

    return `
      <div class="book-card" style="font-size:0.9rem;">
        <div class="book-image-wrap" style="height:140px;">
          ${imageTag}
        </div>
        <div class="book-details" style="padding: 12px;">
          <h4 style="font-size:0.85rem; height:2.4rem; overflow:hidden;" class="book-card-title">${escapeHTML(book.title)}</h4>
          <p style="font-weight:700; color:var(--color-crimson);">${formatCurrency(book.price)}</p>
          ${statusBadge}
          ${deleteBtn}
        </div>
      </div>
    `;
  }).join('');
}

// Delete Book Listing Handler
window.deleteMyBook = async function(bookId) {
  if (!confirm('정말 이 책을 삭제하시겠습니까? 등록된 모든 정보와 채팅 내역이 사라질 수 있습니다.')) {
    return;
  }

  toggleLoading(true);
  await syncDatabase();

  // Remove book
  database.books = database.books.filter(b => b.id !== bookId);
  // Remove associated chats
  database.chats = database.chats.filter(c => c.bookId !== bookId);
  
  if (activeChatId) {
    const currentChatStillExists = database.chats.some(c => c.id === activeChatId);
    if (!currentChatStillExists) activeChatId = null;
  }

  await writeDatabase();
  toggleLoading(false);

  showToast('도서 글이 성공적으로 삭제되었습니다.', 'success');
  renderMyPage();
};

// Edit Profile Submit
profileEditForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const dept = editDepartment.value;
  const pw = editPassword.value;

  toggleLoading(true);
  await syncDatabase();

  const user = database.users.find(u => u.studentId === currentUser.studentId);
  if (!user) {
    toggleLoading(false);
    return;
  }

  user.department = dept;
  if (pw.trim() !== '') {
    user.password = pw;
  }

  currentUser = user;
  localStorage.setItem('ku_user', JSON.stringify(user));

  // Sync back to db
  await writeDatabase();
  toggleLoading(false);

  showToast('개인정보가 성공적으로 수정되었습니다.', 'success');
  
  // Refresh sidebar displays
  userDisplayDept.textContent = dept;
  mypageUserDept.textContent = `${dept} 학부생`;
  editPassword.value = ''; // clear input
});

// HTML escaping helper
function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// 11. BOOTSTRAP APP
function bootstrap() {
  console.log('Bootstrapping App...');
  initApp();
}

if (document.readyState === 'loading') {
  console.log('DOM loading, adding DOMContentLoaded listener...');
  window.addEventListener('DOMContentLoaded', bootstrap);
} else {
  console.log('DOM already loaded, bootstrapping immediately...');
  bootstrap();
}

