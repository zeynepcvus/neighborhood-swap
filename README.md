# NeighborhoodSwap

**Swap with your neighbors — give unused items a second life.**

[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.128-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14-000000?style=flat&logo=next.js&logoColor=white)](https://nextjs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

NeighborhoodSwap is a **neighborhood-based item exchange platform** that allows people to swap unused items with nearby neighbors without spending money.

The platform combines **AI-powered product recognition**, **real-time notifications**, and **location-based filtering** to make local item swapping simple and efficient.

---

# Features

### AI-Powered Product Recognition
Automatically suggests a **title, description, and category** from a product photo using the **Google Gemini API**.

### Neighborhood-Based Filtering
Smart proximity filtering with a fallback chain:

Neighborhood → District → City

### Swap Offer System
Users can send swap offers directly from a product page and **accept or reject incoming offers**.

### Post-Swap Messaging
Each accepted swap automatically opens a **private chat** between users.

### Notification System
Real-time alerts for:

- new offers
- accepted / rejected offers
- new messages
- unread notification badge

### Admin Panel
Admin users can:

- block or delete users
- edit or delete products
- manage swap offers
- view platform statistics

---

# Screenshots


| Home | Add Product | Messaging |
|:----:|:-----------:|:---------:|
| ![](screenshots/homepage.png) | ![](screenshots/add-product.png) | ![](screenshots/messages.png) |
---

# Getting Started

## Prerequisites

- **Python 3.10+**
- **Node.js 18+**
- **Google Gemini API Key**  
https://aistudio.google.com/app/apikey

---

# Installation

## 1. Clone the repository

```bash
git clone https://github.com/your-username/neighborhood-swap.git
cd neighborhood-swap
```

---

## 2. Backend Setup

```bash
cd mahalle_takas_backend
```

Create a virtual environment

```bash
python -m venv .venv
```

Activate it

Windows

```bash
.venv\Scripts\activate
```

macOS / Linux

```bash
source .venv/bin/activate
```

Install dependencies

```bash
pip install fastapi uvicorn sqlalchemy pydantic[email] python-jose[cryptography] \
passlib[bcrypt] python-multipart python-dotenv google-generativeai
```

---

## 3. Frontend Setup

```bash
cd mahalle_takas_web
npm install
```

---

# Environment Variables

Create a `.env` file inside **mahalle_takas_backend**

```env
ADMIN_EMAILS=you@example.com
SECRET_KEY=your-super-secret-key
GEMINI_API_KEY=your-gemini-api-key
```

⚠️ Never commit `.env` files to GitHub.

---

# Run the Project

### Start Backend

```bash
cd mahalle_takas_backend
uvicorn mahalle_takas_backend.main:app --reload
```

Backend will run at:

```
http://127.0.0.1:8000
```

---

### Start Frontend

```bash
cd mahalle_takas_web
npm run dev
```

Frontend will run at:

```
http://localhost:3000
```

---

# Project Structure

```
NeighborhoodSwap
│
├── mahalle_takas_backend
│   ├── core
│   ├── crud
│   ├── dependencies
│   ├── models
│   ├── routers
│   ├── schemas
│   ├── database.py
│   └── main.py
│
├── mahalle_takas_web
│   └── src
│       ├── app
│       ├── components
│       └── lib
│
├── static/images
├── screenshots
├── .gitignore
└── README.md
```

---

# Tech Stack

## Backend

| Technology | Purpose |
|-----------|--------|
FastAPI | REST API framework |
SQLAlchemy | ORM and database management |
SQLite | Lightweight database |
JWT | Authentication |
Passlib + Bcrypt | Password hashing |
Google Gemini API | AI image recognition |

---

## Frontend

| Technology | Purpose |
|-----------|--------|
Next.js | React web framework |
Tailwind CSS | Styling |
shadcn/ui | UI components |
Lucide React | Icons |
TypeScript | Type safety |

---

# API Documentation

Swagger documentation is available at:

```
http://localhost:8000/docs
```

---

# Roadmap

Future improvements may include:

- Map-based product discovery
- Custom ML product classification model
- User rating and trust score system
- Mobile app (React Native)
- Real-time messaging with WebSockets
- Nationwide expansion with full location database
- Safe public swap meeting points

---

# License

This project is licensed under the **MIT License**.