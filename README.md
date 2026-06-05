# Full Stack Bank Application

A Java Spring Boot + MySQL banking API with a React JavaScript dashboard frontend.

## Features

- Admin and user dashboard modes
- Create customers
- Open checking, savings, and business accounts
- Deposit and withdraw money
- Transfer money between accounts
- View account balances and transaction history
- MySQL persistence through Spring Data JPA

Admin mode can manage customers, open accounts, and view all balances. User mode scopes account and ledger views to one selected customer.

## Login

The login page has one username field and one password field. If the credentials match the admin account, the app opens the admin dashboard. Otherwise, it checks for a customer account.

Default admin login:

```text
Username: admin
Password: admin123
```

You can override the admin credentials before starting the backend:

```bash
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD=change_me
```

User login uses the username and password created for that customer by an admin:

```text
Username: customer username
Password: customer password
```

## Project Structure

```text
backend/   Spring Boot REST API
frontend/  React + Vite JavaScript client
```

## Database Setup

Create a MySQL database:

```sql
CREATE DATABASE bank_app;
```

The backend reads these optional environment variables:

```bash
export DB_URL=jdbc:mysql://localhost:3306/bank_app
export DB_USERNAME=root
export DB_PASSWORD=your_password
```

## Run The Backend

Install Maven if it is not already installed, then run:

```bash
cd backend
mvn spring-boot:run
```

The API starts at `http://localhost:8080`.

## Open Backend In Spring Tools Suite

Import the backend as a Maven project:

```text
File > Import > Maven > Existing Maven Projects
```

Select:

```text
/Users/nickdrogaline/Documents/BankAppProject/backend
```

The STS project name is `bankapp-api`, and the Spring Boot main class is `com.example.bank.BankApplication`.

## Open And Close The Frontend

From the project root:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

To close the frontend, press `Control + C` in the terminal where `npm run dev` is running.

If you lost the terminal, find the process using port `5173`:

```bash
lsof -nP -iTCP:5173 -sTCP:LISTEN
```

Then stop it by replacing `PID_NUMBER` with the process ID from the `lsof` output:

```bash
kill PID_NUMBER
```

## API Overview

- `GET /api/customers`
- `POST /api/customers`
- `DELETE /api/customers/{id}`
- `GET /api/accounts`
- `POST /api/accounts`
- `GET /api/customers/{id}/accounts`
- `GET /api/accounts/{id}/transactions`
- `GET /api/customers/{customerId}/accounts/{accountId}/transactions`
- `POST /api/accounts/{id}/deposit`
- `POST /api/accounts/{id}/withdraw`
- `POST /api/transfers`
