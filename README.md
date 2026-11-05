<div align="center">

# 💰 BudgetBuddy 
### Intelligent Student Budget Planning & Expense Management Platform

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Django](https://img.shields.io/badge/Django-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

</div>

---

## 🚀 Project Status: Ahead of Schedule
This project was developed as part of the **Infosys Internship Program**. While the initial timeline required Milestone 1, all core functionalities for **Milestones 1, 2, and 3** are **100% complete and operational**, with advanced features from Milestone 4 (PostgreSQL Migration & Reports) already implemented.

## ✨ Key Features Implemented

### 🔐 1. Secure Authentication & Role Management
*   **Custom User Model:** Extended Django's `AbstractUser` to support roles (Student, Premium, Admin).
*   **JWT Authentication:** Secure login/registration flow using `djangorestframework-simplejwt`.
*   **Protected Routes:** Backend APIs and React components are strictly guarded to ensure user privacy.

### 💸 2. Expense & Income Management
*   **Full CRUD Operations:** Users can seamlessly Add, Read, Update, and Delete financial records.
*   **Categorization:** Expenses are categorized (Food, Travel, Education, etc.).
*   **Data Isolation:** Backend logic ensures users can only ever access their own data using custom `get_queryset` overrides.

### 🎯 3. Budget & Savings Goals (The "Vault" Logic)
*   **Budget Utilization Tracker:** Dynamic progress bars that change color (Green -> Orange -> Red) based on spending limits.
*   **Savings Vault:** Users can allocate funds to specific goals. Locked funds are safely deducted from the "Available Balance" so they aren't accidentally spent.

### 📊 4. Advanced Analytics Dashboard
*   **Recharts Integration:** Real-time Bar Charts (Income vs. Expenses) and Donut Charts (Category Breakdown).
*   **Financial Summaries:** Auto-calculated metrics for Total Income, Total Expenses, and Net Savings.

### 🔔 5. Smart Notifications & Email Alerts
*   **Backend Triggers:** If an expense exceeds $500, Django automatically generates a system alert.
*   **Real-Time Emails:** Integrated **Django SMTP** to send formatted email warnings directly to the user's registered Gmail address.
*   **In-App Bell:** React UI fetches alerts and displays a pulsing red badge with a hover dropdown.

### 📥 6. Export & Reporting
*   **CSV Export:** Instant download of transaction history.
*   **PDF Generation:** Backend utilizes `ReportLab` to generate formatted PDF expense reports.
*   *(API ready for Excel export using `openpyxl`)*.

---

## 🛠️ Technology Stack

**Frontend:**
*   ⚛️ React.js (Vite)
*   🎨 Tailwind CSS (Custom Light/Emerald theme)
*   📈 Recharts (Data Visualization)
*   📡 Axios (API Communication)
*   🎯 Lucide-React (Icons)

**Backend & Database:**
*   🐍 Python & Django
*   🛠️ Django REST Framework (DRF)
*   🔑 SimpleJWT (Authentication)
*   🐘 **PostgreSQL** (Hosted on Supabase)
*   📧 Django Core Mail (SMTP)

---

## 📂 Project Architecture

```text
BudgetBuddy-AI-Tool/
│
├── backend/                # Django REST API
│   ├── config/             # Main settings & URLs
│   ├── core/               # Models, Views, Serializers, Admin
│   ├── manage.py
│   ├── requirements.txt
│   └── .env                # (Ignored in Git) DB credentials & Email SMTP
│
├── frontend/               # React SPA Application
│   ├── src/                # Components, App.jsx, CSS
│   ├── public/
│   └── package.json
│
├── .gitignore              # Protects venv, node_modules, and .env
└── README.md