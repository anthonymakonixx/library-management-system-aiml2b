# LuminaLib - Premium Library Management System

A sleek, responsive, and fully functional Library Management System built using **HTML5, CSS3 (Vanilla), and ES6+ JavaScript**.

## ✨ Features

### 🛡️ Admin Portal
- **Dashboard**: Track total books, active borrows, and members.
- **Inventory Control**: Add, Edit, and Delete books from the collection.
- **Borrow Log**: Real-time tracking of which user borrowed which book and their due dates.
- **Instant Search**: Quickly filter books by title or author.

### 📖 User (Member) Portal
- **Account Creation**: Sign up and manage your library profile.
- **Smart Catalog**: Browse books with category filters and search.
- **Borrowing System**: Borrow books with custom deadlines (Max 3 per user).
- **Return Tracking**: Easily return books and monitor deadlines.
- **Deadline Notifications**: Automatic alerts for books due within 2 days.

## 🚀 How to Run Locally

1. **Clone or Download** this directory to your machine.
2. **Open index.html** in any modern web browser (Chrome, VS Code Live Server, Firefox, Edge).
   - *Alternative*: Right-click `index.html` and select "Open with... Browser".
3. **Admin Credentials (Fixed)**:
   - **Username**: `admin`
   - **Password**: `admin123`
4. **User Portal**:
   - Go to the Member portal and click **"Join now"** to create a test account.

## 🛠️ Built With
- **Vanilla CSS**: No external frameworks. Features glassmorphism, responsive grids, and modern typography ('Inter').
- **Vanilla JavaScript**: Modular logic handled via `db`, `auth`, `books`, and `ui` objects.
- **localStorage**: Data persists even after browser refreshes.

## 📁 Project Structure
- `index.html`: The core SPA-style structure.
- `style.css`: Design system, animations, and layout.
- `script.js`: Core logic for auth, data management, and DOM manipulation.
- `README.md`: Project documentation.
