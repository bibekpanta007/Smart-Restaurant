# Everest Kitchen – Smart Restaurant Management System

SODV2201 course project by Bibek Panta.

A restaurant system where customers can browse the menu, order food and book tables, and admins can manage the menu, orders and reservations.

- `client/` – React frontend (Assignment 1). It still uses localStorage for its data.
- `server/` – Node.js + Express REST API with MySQL (Assignment 2).
- Connecting the frontend to the API is the final project.

## Tech Used

- Frontend: React, Vite, React Router, Context API
- Backend: Node.js, Express, MySQL (mysql2)
- Security: bcrypt for passwords, JWT for login, customer and admin roles
- Testing: Postman

## How to Run the Backend

1. Install Node.js and MySQL.
2. Open `server/database/schema.sql` in MySQL Workbench and run it. This creates the `everest_kitchen` database and its tables.
3. Install the packages:
   ```
   cd server
   npm install
   ```
4. Copy `server/.env.example` to `server/.env` and fill in your own MySQL password, a JWT secret and an admin password.
   You can make a JWT secret with:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
5. Create the admin account and add the menu:
   ```
   npm run create-admin
   npm run seed-menu
   ```
6. Start the server:
   ```
   npm run dev
   ```
   The API runs on http://localhost:5000 (check http://localhost:5000/api/health).

The `.env` file is in `.gitignore`, so passwords and secrets are not pushed to GitHub.

## How to Run the Frontend

```
cd client
npm install
npm run dev
```

Then open http://localhost:5173.

## API Endpoints

For protected routes, send the token from login in the header: `Authorization: Bearer <token>`.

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
- Reservations must be in the future, between 11:00 and 21:00, for 1 to 20 guests.
- A time slot can have at most 3 bookings, and the same customer can't book the same slot twice.
- Customers can only see and change their own account, orders and reservations.
- Passwords are hashed and never sent back by the API.

## Credits

Food photos in the frontend are from Pexels (free to use).
