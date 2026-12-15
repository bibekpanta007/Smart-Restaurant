# Everest Kitchen – Smart Restaurant Management System

SODV2201 course project by Bibek Panta.

A full-stack restaurant web app. Customers can browse the menu, order food, book tables and special events, and chat with an assistant. Admins can manage the menu, orders, reservations and users from a dashboard.

- `client/` – React frontend (Assignment 1)
- `server/` – Node.js + Express REST API with MySQL (Assignment 2)
- Final project – the frontend and backend are connected, so all data is stored in and loaded from the MySQL database.

## Tech Used

- Frontend: React, Vite, React Router, Context API, react-icons
- Backend: Node.js, Express, MySQL (mysql2)
- Security: bcrypt for passwords, JWT for login sessions, customer and admin roles
- Testing: Postman

## Features

**Customers**

- Browse the menu with search and filters (category, dietary, price)
- Cart, then checkout for pickup or delivery (payment is simulated)
- Order confirmation with a live status tracker that updates when the admin changes the status
- Book a table or a special event (birthday, corporate) with extra requirements
- View and cancel their own reservations
- Profile with order history and reservations
- Chat assistant that answers from the database (today's special, dietary options, recommendations, last order)

**Admins**

- Dashboard with stats: orders, revenue, popular dishes, customers
- Add, edit and delete menu items, change availability and choose today's special
- Monitor orders and update their status (new orders appear automatically every 10 seconds)
- Approve or cancel reservations and events (new bookings appear automatically)
- View all users

**Other**

- Mobile-responsive design for customer and admin pages

## How the Frontend and Backend Work Together

- `client/src/api.js` sends every request to the API. It adds the JWT token to each request and turns API errors into messages shown on the page.
- After login, the token is saved in the browser, so the user stays logged in after a refresh. On page load, the app checks the token with `/api/auth/me`.
- The React contexts (`AuthContext`, `MenuContext`, `OrderContext`, `ReservationContext`) load data from the API and keep it in state, so every page shows the same up-to-date data.
- The backend checks the token and the user's role on protected routes, so customers can only see their own orders and reservations, and only admins can use the management features.
- The cart stays in the browser until checkout, when the order is sent to the API and saved in MySQL.

## How to Run the Project

### 1. Database

1. Install Node.js and MySQL.
2. Open `server/database/schema.sql` in MySQL Workbench and run it. This creates the `everest_kitchen` database and its tables.

### 2. Backend

```
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and fill in your own MySQL password, a JWT secret and an admin password.
You can make a JWT secret with:

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then create the admin account, add the menu and start the server:

```
npm run create-admin
npm run seed-menu
npm run dev
```

The API runs on http://localhost:5000 (check http://localhost:5000/api/health).

The `.env` file is in `.gitignore`, so passwords and secrets are not pushed to GitHub.

### 3. Frontend

Open a second terminal:

```
cd client
npm install
npm run dev
```

Then open http://localhost:5173. The backend must be running at the same time.

## API Endpoints

For protected routes, the token from login is sent in the header: `Authorization: Bearer <token>`.

**Auth**

- `POST /api/auth/register` – create a customer account
- `POST /api/auth/login` – log in and get a token
- `GET /api/auth/me` – your own account (logged in)

**Users**

- `GET /api/users` – all users (admin)
- `POST /api/users` – create a user (admin)
- `GET /api/users/:id` – view a user (admin or your own account)
- `PUT /api/users/:id` – update a user (admin or your own account)
- `DELETE /api/users/:id` – delete a user (admin)

**Menu**

- `GET /api/menu` – all dishes, with filters `?category=`, `?dietary=`, `?search=`, `?maxPrice=`
- `GET /api/menu/special` – today's special
- `GET /api/menu/:id` – one dish
- `POST /api/menu` – add a dish (admin)
- `PUT /api/menu/:id` – update a dish (admin)
- `DELETE /api/menu/:id` – delete a dish (admin)
- `PATCH /api/menu/:id/special` – set today's special (admin)

**Orders**

- `POST /api/orders` – place an order (customer)
- `GET /api/orders` – customers see their own orders, admins see all
- `GET /api/orders/:id` – order details
- `POST /api/orders/:id/items` – add a dish to an order
- `PATCH /api/orders/:id/items/:menuItemId` – change a quantity
- `DELETE /api/orders/:id/items/:menuItemId` – remove a dish
- `PATCH /api/orders/:id/status` – update the status (customers can only cancel)

**Reservations and Events**

- `POST /api/reservations` – book a table or a special event (customer)
- `GET /api/reservations` – customers see their own, admins see all (`?type=event` for events only)
- `GET /api/reservations/:id` – reservation details
- `PUT /api/reservations/:id` – change a reservation
- `PATCH /api/reservations/:id/status` – approve or cancel (customers can only cancel)
- `DELETE /api/reservations/:id` – delete a reservation (admin)

**Admin Dashboard**

- `GET /api/admin/dashboard` – stats for orders, revenue, popular dishes, reservations and the menu (admin)

**Chat Assistant**

- `POST /api/chat` – send `{ "message": "..." }` and get a reply

The chat assistant is simulated (no outside AI service). Questions about today's special, vegetarian and vegan dishes, the most popular dessert, recommendations and your last order are answered from the database. Other common questions use a small set of fixed answers.

## Main Rules

- Order prices and totals are always calculated on the server from the database.
- Unavailable dishes can't be ordered, and quantities must be between 1 and 20.
- Orders can only be changed before the kitchen starts preparing them.
- Admin accounts can't place orders or make reservations.
- Reservations must be in the future, between 11:00 and 21:00, for 1 to 20 guests.
- A time slot can have at most 3 bookings, and the same customer can't book the same slot twice.
- Customers can only see and change their own account, orders and reservations.
- Passwords are hashed and never sent back by the API.

## Credits

Food photos are from Pexels (free to use).
