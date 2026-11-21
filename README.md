<div align="center">

# 💰 BudgetBuddy

### Intelligent Student Budget Planning & Expense Management Platform

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Django](https://img.shields.io/badge/Django-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

*A full-stack personal finance management platform designed to help students track expenses, manage budgets, set savings goals, and visualize their financial habits.*

</div>

---

## 🚀 Project Status: All Milestones Complete

This project was developed as part of the **Infosys Internship Program**. The application is fully functional, tested, and production-ready.

- [x] **Milestone 1:** Database Design & JWT Authentication
- [x] **Milestone 2:** Expense & Income Management (CRUD)
- [x] **Milestone 3:** Savings Goals, Analytics & Notifications
- [x] **Milestone 4:** PostgreSQL Migration, Testing & Deployment

---

## ✨ Key Features

### 🔐 Secure Authentication
*   **Custom User Model:** Extended Django's `AbstractUser` for role-based access (Student, Premium, Admin).
*   **JWT Auth Flow:** Secure login/registration using `SimpleJWT`. React intercepts requests via Axios to attach Bearer tokens.
*   **Data Isolation:** Backend querysets are strictly filtered (`request.user`) to ensure users can only access their own data.

### 💸 Core Financial Modules
*   **Expense Tracking:** Full CRUD operations with categorization (Food, Travel, Shopping, etc.).
*   **Income Management:** Track multiple income sources like Pocket Money, Scholarships, and Freelancing.
*   **Budget Planning:** Set monthly spending limits with dynamic visual alerts (Safe, Warning, Danger).
*   **Savings Vault:** Create goals (e.g., "New Laptop") and lock funds securely away from the spendable balance.

### 🔔 Smart Notifications & Exports
*   **Automated Email Alerts:** Integrated Django SMTP to send real-time email warnings if a single expense exceeds $500.
*   **In-App Bell:** A dynamic notification dropdown for in-app alerts.
*   **Reporting:** Backend APIs using `ReportLab` and `openpyxl` to generate and download PDF, Excel, and CSV reports.

### 📊 Advanced Analytics
*   **Interactive Dashboard:** Built with **Recharts**, featuring Bar Charts (Income vs. Expense) and Pie Charts (Category Breakdown).
*   **Cash Flow Trends:** A Line Chart visualizing financial trends over time.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS, Axios, Recharts, Lucide Icons |
| **Backend** | Python, Django, Django REST Framework (DRF) |
| **Database** | PostgreSQL (Hosted on Supabase) |
| **Auth** | JSON Web Tokens (SimpleJWT) |
| **Testing** | Django `APITestCase` (Automated API testing) |

---

## 📂 Project Architecture

```text
BudgetBuddy-AI-Tool/
│
├── backend/                # Django REST API
│   ├── config/             # Main settings & URLs
│   ├── core/               # Models, Views, Serializers, Tests
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/               # React SPA Application
│   ├── src/                # Components, App.jsx, Tailwind config
│   └── package.json
│
├── .gitignore              # Protects venv, node_modules, .env
└── README.md