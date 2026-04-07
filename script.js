/**
 * LuminaLib - Premium Library Management System
 * Core logic for Authentication, Data Management, Theme, Operations, and Motion.
 */

// --- DATA ACCESS LAYER ---
const db = {
    getBooks: () => JSON.parse(localStorage.getItem('books')) || [],
    saveBooks: (books) => localStorage.setItem('books', JSON.stringify(books)),
    
    getUsers: () => JSON.parse(localStorage.getItem('users')) || [],
    saveUsers: (users) => localStorage.setItem('users', JSON.stringify(users || [])),
    
    getBorrows: () => JSON.parse(localStorage.getItem('borrows')) || [],
    saveBorrows: (borrows) => localStorage.setItem('borrows', JSON.stringify(borrows || [])),
    
    getCurrentUser: () => JSON.parse(localStorage.getItem('currentUser')),
    setCurrentUser: (user) => localStorage.setItem('currentUser', JSON.stringify(user)),
    
    clearSession: () => localStorage.removeItem('currentUser')
};

// Seed initial data if empty
if (db.getBooks().length === 0) {
    db.saveBooks([
        { id: '1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Fiction', status: 'available' },
        { id: '2', title: 'Clean Code: A Handbook of Agile', author: 'Robert C. Martin', category: 'Software', status: 'available' },
        { id: '3', title: 'Atomic Habits', author: 'James Clear', category: 'Self-Help', status: 'available' }
    ]);
}

// --- MOTION & FEEDBACK (TOASTS) ---
const toast = {
    show: (msg, type = 'success') => {
        const container = document.getElementById('toast-container');
        if(!container) return;
        const el = document.createElement('div');
        el.className = `toast`;
        
        let icon = type === 'success' 
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>` 
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

        el.innerHTML = `${icon} <span class="text-sm" style="font-weight: 500;">${msg}</span>`;
        container.appendChild(el);
        
        setTimeout(() => {
            el.style.animation = 'toastLeave 0.3s forwards cubic-bezier(0.2,0.9,0.2,1)';
            setTimeout(() => el.remove(), 300);
        }, 3500);
    }
};

const anim = {
    number: (el, start, end, duration = 800) => {
        if(!el) return;
        const range = end - start;
        let startTime = null;
        const step = (ts) => {
            if (!startTime) startTime = ts;
            const progress = Math.min((ts - startTime) / duration, 1);
            el.textContent = Math.floor(start + range * progress);
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }
};

// --- AUTHENTICATION LOGIC ---
const auth = {
    login: (id, pw, type) => {
        if (type === 'admin') {
            if (id === 'admin' && pw === 'admin123') {
                const adminUser = { username: 'admin', role: 'admin', name: 'System Admin' };
                db.setCurrentUser(adminUser);
                ui.renderDashboard('admin');
                toast.show('Admin Authentication Successful', 'success');
                return true;
            }
            toast.show('Invalid Admin credentials', 'error');
            return false;
        } else {
            const users = db.getUsers();
            const user = users.find(u => (u.username === id || u.email === id) && u.password === pw);
            if (user) {
                db.setCurrentUser({ ...user, role: 'user' });
                ui.renderDashboard('user');
                toast.show(`Welcome back, ${user.name}`, 'success');
                return true;
            }
            toast.show('Invalid member credentials', 'error');
            return false;
        }
    },

    signup: (name, username, password) => {
        const users = db.getUsers();
        if (users.some(u => u.username === username)) {
            toast.show('Username already taken', 'error');
            return false;
        }
        const newUser = { id: Date.now().toString(), name, username, password, createdAt: new Date() };
        users.push(newUser);
        db.saveUsers(users);
        toast.show('Enrollment verified. Please sign in.', 'success');
        ui.toggleUserAuth(false);
        return true;
    },

    logout: () => {
        db.clearSession();
        window.location.reload();
    }
};

// --- BOOK MANAGEMENT LOGIC ---
const books = {
    addOrUpdate: (id, title, author, category) => {
        const bookList = db.getBooks();
        if (id) {
            const index = bookList.findIndex(b => b.id === id);
            bookList[index] = { ...bookList[index], title, author, category };
            toast.show('Asset updated successfully', 'success');
        } else {
            bookList.push({ id: Date.now().toString(), title, author, category, status: 'available' });
            toast.show('New asset registered into the catalog', 'success');
        }
        db.saveBooks(bookList);
        ui.renderDashboard('admin');
        ui.closeModal();
    },

    delete: (id) => {
        if (!confirm('Authorize continuous removal of this resource?')) return;
        const bookList = db.getBooks();
        const filtered = bookList.filter(b => b.id !== id);
        db.saveBooks(filtered);
        ui.renderDashboard('admin');
        toast.show('Asset scrubbed from inventory', 'success');
    },

    borrow: (bookId) => {
        const user = db.getCurrentUser();
        const borrows = db.getBorrows();
        const userBorrows = borrows.filter(b => b.userId === user.id && b.status === 'borrowed');
        
        if (userBorrows.length >= 3) {
            toast.show('Allowance limit (3) reached', 'error');
            return;
        }

        const book = db.getBooks().find(b => b.id === bookId);
        if (book.status !== 'available') {
            toast.show('Resource checked out by another entity', 'error');
            return;
        }

        ui.openBorrowModal(book);
    },

    confirmBorrow: () => {
        const bookId = document.getElementById('borrow-modal').dataset.bookId;
        const dueDate = document.getElementById('borrow-due-date').value;
        if (!dueDate) return toast.show('Please append a contract deadline', 'error');

        const user = db.getCurrentUser();
        const borrows = db.getBorrows();
        const bookList = db.getBooks();

        const bookIndex = bookList.findIndex(b => b.id === bookId);
        bookList[bookIndex].status = 'borrowed';
        
        borrows.push({
            id: Date.now().toString(),
            userId: user.id,
            userName: user.name,
            bookId: bookId,
            bookTitle: bookList[bookIndex].title,
            borrowDate: new Date().toISOString().split('T')[0],
            dueDate: dueDate,
            status: 'borrowed'
        });

        db.saveBooks(bookList);
        db.saveBorrows(borrows);
        
        ui.closeModal();
        ui.renderDashboard('user');
        toast.show('Contract Authorized!', 'success');
    },

    return: (borrowId) => {
        if (!confirm('Confirm return of this resource?')) return;
        
        const borrows = db.getBorrows();
        const borrowIndex = borrows.findIndex(b => b.id === borrowId);
        const bookId = borrows[borrowIndex].bookId;

        borrows[borrowIndex].status = 'returned';
        borrows[borrowIndex].returnDate = new Date().toISOString().split('T')[0];

        const bookList = db.getBooks();
        const bookIndex = bookList.findIndex(b => b.id === bookId);
        if (bookIndex !== -1) bookList[bookIndex].status = 'available';

        db.saveBooks(bookList);
        db.saveBorrows(borrows);
        
        ui.renderDashboard('user');
        toast.show('Asset returned to central inventory', 'success');
    }
};

// --- UI CONTROLLER ---
const ui = {
    initTheme: () => {
        const theme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', theme);
        ui.updateThemeIcon(theme);
    },

    toggleTheme: () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        ui.updateThemeIcon(newTheme);
    },

    updateThemeIcon: (theme) => {
        document.getElementById('theme-icon-sun').classList.toggle('hidden', theme === 'light');
        document.getElementById('theme-icon-moon').classList.toggle('hidden', theme === 'dark');
    },

    showSection: (sectionId) => {
        document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden'));
        const target = document.getElementById(sectionId);
        if(target) target.classList.remove('hidden');
        
        const isAuth = ['admin-dashboard-section', 'user-dashboard-section'].includes(sectionId);
        document.getElementById('auth-actions').classList.toggle('hidden', !isAuth);
        
        if (isAuth) {
            const user = db.getCurrentUser();
            document.getElementById('user-display').textContent = `${user.name.split(' ')[0]}`;
        }
    },

    toggleUserAuth: (isSignup) => {
        document.getElementById('user-login-view').classList.toggle('hidden', isSignup);
        document.getElementById('user-signup-view').classList.toggle('hidden', !isSignup);
    },

    openModal: (modalId, data = null) => {
        document.getElementById('modal-container').classList.remove('hidden');
        document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
        const modal = document.getElementById(modalId);
        modal.classList.remove('hidden');

        if (modalId === 'add-book-modal' && data) {
            document.getElementById('modal-title').textContent = 'Update Asset signature';
            document.getElementById('edit-book-id').value = data.id;
            document.getElementById('book-title').value = data.title;
            document.getElementById('book-author').value = data.author;
            document.getElementById('book-category').value = data.category || '';
        } else if (modalId === 'add-book-modal') {
            document.getElementById('modal-title').textContent = 'Register New Asset';
            document.getElementById('book-form').reset();
            document.getElementById('edit-book-id').value = '';
        }
    },

    openBorrowModal: (book) => {
        document.getElementById('modal-container').classList.remove('hidden');
        document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
        const modal = document.getElementById('borrow-modal');
        modal.classList.remove('hidden');
        modal.dataset.bookId = book.id;
        document.getElementById('borrow-book-title').textContent = book.title;
        
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('borrow-due-date').setAttribute('min', today);
        document.getElementById('borrow-due-date').value = '';
    },

    closeModal: () => {
        document.getElementById('modal-container').classList.add('hidden');
    },

    renderDashboard: (type) => {
        if (type === 'admin') {
            ui.showSection('admin-dashboard-section');
            ui.renderAdminStats();
            ui.renderAdminBooks();
            ui.renderAdminRecentBorrows();
        } else {
            ui.showSection('user-dashboard-section');
            ui.renderUserStats();
            ui.renderUserBooks();
            ui.renderUserMyBorrows();
            ui.checkDeadlines();
        }
    },

    renderAdminStats: () => {
        const books = db.getBooks();
        const borrows = db.getBorrows().filter(b => b.status === 'borrowed');
        const users = db.getUsers();
        
        anim.number(document.getElementById('stats-total-books'), 0, books.length, 800);
        anim.number(document.getElementById('stats-borrowed-books'), 0, borrows.length, 800);
        anim.number(document.getElementById('stats-total-users'), 0, users.length, 800);
    },

    renderAdminBooks: (filter = '') => {
        const tableBody = document.getElementById('books-table-body');
        
        // Show Skeletons
        tableBody.innerHTML = Array(3).fill(`<tr><td colspan="3"><div class="skeleton" style="height: 48px; width: 100%; border-radius: var(--radius-sm);"></div></td></tr>`).join('');
        
        setTimeout(() => {
            const bookList = db.getBooks();
            const filtered = bookList.filter(b => 
                b.title.toLowerCase().includes(filter.toLowerCase()) || 
                b.author.toLowerCase().includes(filter.toLowerCase())
            );

            tableBody.innerHTML = filtered.map(b => `
                <tr class="table-row">
                    <td>
                        <div style="font-weight: 600; color: var(--text-main); margin-bottom: 2px;">${b.title}</div>
                        <div class="text-muted text-sm">${b.author} • ${b.category || 'General'}</div>
                    </td>
                    <td>
                        <span class="badge ${b.status === 'available' ? 'badge-success' : 'badge-danger'}">
                            ${b.status}
                        </span>
                    </td>
                    <td style="text-align: right;">
                        <div class="row-actions">
                            <button class="btn btn-outline" style="padding: 0.3rem 0.6rem; font-size: 0.75rem; margin-right: 0.25rem;" onclick="ui.openModal('add-book-modal', {id: '${b.id}', title: '${b.title.replace(/'/g, "\\'")}', author: '${b.author.replace(/'/g, "\\'")}', category: '${b.category}'})">Edit</button>
                            <button class="btn btn-danger" style="padding: 0.3rem 0.6rem; font-size: 0.75rem;" onclick="books.delete('${b.id}')">Delete</button>
                        </div>
                    </td>
                </tr>
            `).join('') || `<tr><td colspan="3" class="text-muted" style="text-align: center; padding: 3rem;">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 1rem; opacity: 0.3;"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                No resources found aligning with search.</td></tr>`;
        }, 400); // Simulated network delay for effect
    },

    renderAdminRecentBorrows: () => {
        const log = document.getElementById('borrows-log');
        log.innerHTML = Array(2).fill('<div class="skeleton" style="height: 60px; width: 100%; border-radius: var(--radius-sm); margin-bottom: 1rem;"></div>').join('');
        
        setTimeout(() => {
            const borrows = db.getBorrows().sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
            log.innerHTML = borrows.slice(0, 6).map(b => `
                <div style="padding-bottom: 1rem; border-bottom: 1px solid var(--border-color);">
                    <div style="font-weight: 600; font-size: 0.95rem; margin-bottom: 0.25rem;">${b.bookTitle}</div>
                    <div class="text-muted text-sm mb-4">
                        <span style="color: var(--text-main); font-weight: 500;">${b.userName}</span> • Due: ${b.dueDate}
                    </div>
                    <div>
                        <span class="badge ${b.status === 'borrowed' ? 'badge-danger' : 'badge-success'}" style="font-size: 0.65rem;">
                            ${b.status === 'borrowed' ? 'Active Contract' : 'Concluded'}
                        </span>
                    </div>
                </div>
            `).join('') || `
                <div class="text-muted text-sm flex-col items-center" style="padding: 2rem 0; text-align: center;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 0.5rem; opacity: 0.5;"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    No activity recorded recently.
                </div>
            `;
        }, 400);
    },

    renderUserStats: () => {
        const user = db.getCurrentUser();
        const borrows = db.getBorrows().filter(b => b.userId === user.id && b.status === 'borrowed');
        
        anim.number(document.getElementById('user-borrow-count').childNodes[0], 0, borrows.length, 500);
        document.getElementById('user-borrow-count').innerHTML = `${borrows.length} <span class="text-muted">/ 3</span>`;
        document.getElementById('user-limit-progress').style.width = `${(borrows.length / 3) * 100}%`;
    },

    renderUserBooks: (filter = '') => {
        const grid = document.getElementById('user-book-grid');
        grid.innerHTML = Array(4).fill('<div class="card skeleton" style="height: 160px;"></div>').join('');
        
        setTimeout(() => {
            const bookList = db.getBooks();
            const filtered = bookList.filter(b => 
                b.title.toLowerCase().includes(filter.toLowerCase()) || 
                b.author.toLowerCase().includes(filter.toLowerCase()) ||
                (b.category && b.category.toLowerCase().includes(filter.toLowerCase()))
            );

            grid.innerHTML = filtered.map(b => `
                <div class="card card-hover flex-col" style="padding: 1.5rem; justify-content: space-between;">
                    <div>
                        <div style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--primary); margin-bottom: 0.5rem;">
                            ${b.category || 'General Collection'}
                        </div>
                        <h3 style="font-size: 1.1rem; line-height: 1.4; margin-bottom: 0.25rem;">${b.title}</h3>
                        <p class="text-muted text-sm mb-4">${b.author}</p>
                    </div>
                    
                    <div class="mt-4">
                        ${b.status === 'available' 
                            ? `<button class="btn btn-primary" style="width: 100%;" onclick="books.borrow('${b.id}')">Request Resource</button>`
                            : `<button class="btn btn-outline" style="width: 100%; cursor: not-allowed; opacity: 0.7;" disabled>Checked Out</button>`
                        }
                    </div>
                </div>
            `).join('') || `
                <div style="grid-column: 1 / -1; text-align: center; padding: 4rem;">
                    <p class="text-muted">No resources match your filter criteria.</p>
                </div>
            `;
        }, 500);
    },

    renderUserMyBorrows: () => {
        const list = document.getElementById('my-borrows-list');
        list.innerHTML = Array(2).fill('<div class="skeleton" style="height: 80px; width: 100%; border-radius: var(--radius-sm); margin-bottom: 0.5rem;"></div>').join('');
        
        setTimeout(() => {
            const user = db.getCurrentUser();
            const myBorrows = db.getBorrows().filter(b => b.userId === user.id && b.status === 'borrowed');

            list.innerHTML = myBorrows.map(b => `
                <div style="padding: 1rem; background: var(--bg-main); border-radius: var(--radius-sm); border: 1px solid var(--border-color); margin-bottom: 0.5rem;">
                    <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 0.25rem; line-height: 1.3;">${b.bookTitle}</div>
                    <div class="text-muted" style="font-size: 0.75rem; margin-bottom: 0.75rem;">Return by: ${b.dueDate}</div>
                    <button class="btn btn-outline" style="width: 100%; padding: 0.35rem; font-size: 0.75rem;" onclick="books.return('${b.id}')">Log Return</button>
                </div>
            `).join('') || '<p class="text-muted text-sm mt-4 text-center">No active authorizations.</p>';
        }, 400);
    },

    checkDeadlines: () => {
        const user = db.getCurrentUser();
        const myBorrows = db.getBorrows().filter(b => b.userId === user.id && b.status === 'borrowed');
        const today = new Date();
        today.setHours(0,0,0,0);
        
        setTimeout(() => {
            myBorrows.forEach(b => {
                const due = new Date(b.dueDate);
                due.setHours(0,0,0,0);
                const diffTime = due - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                
                if (diffDays <= 2 && diffDays >= 0) {
                    toast.show(`Attention: "${b.bookTitle}" terminates in ${diffDays} day(s)!`, 'error');
                }
            });
        }, 1500); // Wait a beat before showing alerts
    }
};

// --- EVENT LISTENERS ---
document.addEventListener('DOMContentLoaded', () => {
    ui.initTheme();

    document.getElementById('admin-login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        auth.login(document.getElementById('admin-username').value, document.getElementById('admin-password').value, 'admin');
    });

    document.getElementById('user-login-form').addEventListener('submit', (e) => {
        e.preventDefault();
        auth.login(document.getElementById('user-login-id').value, document.getElementById('user-login-pw').value, 'user');
    });

    document.getElementById('user-signup-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const user = document.getElementById('signup-username').value;
        const pass = document.getElementById('signup-password').value;
        auth.signup(name, user, pass);
    });

    document.getElementById('book-form').addEventListener('submit', (e) => {
        e.preventDefault();
        books.addOrUpdate(
            document.getElementById('edit-book-id').value,
            document.getElementById('book-title').value,
            document.getElementById('book-author').value,
            document.getElementById('book-category').value
        );
    });

    const adminSearch = document.getElementById('admin-search');
    if(adminSearch) adminSearch.addEventListener('input', (e) => ui.renderAdminBooks(e.target.value));
    
    const userSearch = document.getElementById('user-search');
    if(userSearch) userSearch.addEventListener('input', (e) => ui.renderUserBooks(e.target.value));

    const user = db.getCurrentUser();
    if (user) {
        ui.renderDashboard(user.role);
    }
});
