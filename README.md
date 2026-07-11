# Booking Platform REST API

A modern, containerized, and scalable Booking Platform REST API built using **NestJS**, **TypeScript**, **TypeORM**, and **PostgreSQL**.

The system handles service management and customer booking scheduling, enforcing complex business rules, preventing double-bookings concurrently via database partial unique indexes, and leveraging JWT authentication with refresh token rotation.

---

## Technical Stack
* **Framework**: NestJS (TypeScript with strict typing enabled)
* **Database**: PostgreSQL (relational DB with strict constraints)
* **ORM**: TypeORM (dynamic configurations and database CLI migrations)
* **Authentication**: Passport.js (JWT Access Token + Refresh Token Rotation)
* **API Documentation**: OpenAPI (Swagger UI)
* **Validation**: class-validator & class-transformer (strict parameter sanitization)
* **Containerization**: Docker & Docker Compose

---

## Project Structure
```
src/
├── main.ts                         # Entry point, global pipes, filters, Swagger setup
├── app.module.ts                   # Main application module
├── database/
│   ├── database.module.ts          # Configures TypeORM dynamically
│   ├── typeorm.config.ts           # TypeORM CLI DataSource configuration
│   └── migrations/                 # PostgreSQL migration scripts
├── common/
│   ├── decorators/
│   │   ├── get-user.decorator.ts   # Retrieves user from Request object
│   │   └── public.decorator.ts     # Bypasses global JWT AuthGuard
│   ├── filters/
│   │   └── http-exception.filter.ts# Global HttpException formatter
│   └── pagination/
│       ├── page-options.dto.ts     # DTO for paginated lists parameters
│       ├── page-meta.dto.ts        # Math metrics for page sizes
│       └── page.dto.ts             # Wrapped paginated response
└── modules/
    ├── auth/                       # Signup, login, logout, token refresh
    ├── users/                      # Internal user query handling (Bcrypt password storage)
    ├── services/                   # Service configurations CRUD
    └── bookings/                   # Booking CRUD, filters, validations, duplicate checks
```

---

## Installation & Setup

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or v20)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommended for container running)

### 1. Clone the repository and install dependencies locally
```bash
git clone <repository-url>
cd EN2H
npm install
```

### 2. Environment Variables Configuration
Copy the template environment variables and adjust them if necessary.
```bash
cp .env.example .env
```

| Variable | Description | Default Value |
| :--- | :--- | :--- |
| `PORT` | Local NestJS Server Port | `3000` |
| `DB_HOST` | Database Host (use `db` inside Docker, `localhost` locally) | `localhost` / `db` |
| `DB_PORT` | PostgreSQL Internal Database Port | `5432` |
| `DB_PORT_HOST` | Database Port mapped on Host OS | `5432` |
| `DB_USERNAME` | PostgreSQL Admin Username | `postgres` |
| `DB_PASSWORD` | PostgreSQL Admin Password | `postgres` |
| `DB_DATABASE` | PostgreSQL Database Name | `booking_platform` |
| `JWT_SECRET` | Secret key for signing Access Tokens | `super-secret-access-token-key-...` |
| `JWT_EXPIRATION` | Lifespan of Access Token | `15m` |
| `JWT_REFRESH_SECRET`| Secret key for signing Refresh Tokens | `super-secret-refresh-token-key-...` |
| `JWT_REFRESH_EXPIRATION`| Lifespan of Refresh Token | `7d` |

---

## Database Setup & Running Migrations

To support professional and scalable environments, the application uses **TypeORM Migration files**.

### Local Database Setup (Without Docker)
1. Ensure your local PostgreSQL service is running.
2. Create a database named `booking_platform` (or matching your `.env`).
3. Run the migrations:
   ```bash
   npm run migration:run
   ```

### Docker Compose Run (Highly Recommended)
Docker Compose will automatically set up the PostgreSQL database container, create the database, run the NestJS container, and auto-synchronize schemas.
```bash
docker compose up --build
```
This single command spins up:
- A PostgreSQL database running on port `5432` on the host machine.
- The NestJS API running on port `3000` on the host machine.

---

## Running the Application (Locally)
If running outside of Docker:
```bash
# Development mode with hot-reloading
npm run start:dev

# Production build and run
npm run build
npm run start:prod
```

---

## API Documentation (Swagger)
When the application is running, the interactive API documentation is automatically generated:
* **Swagger UI Endpoint**: [http://localhost:3000/api/docs](http://localhost:3000/api/docs)
* **JSON Raw Spec Endpoint**: `http://localhost:3000/api/docs-json`

You can perform testing directly from the Swagger UI:
1. Call `/auth/register` to register an admin user.
2. Call `/auth/login` to obtain an `accessToken`.
3. Click **Authorize** at the top of the Swagger page, paste your `accessToken`, and start testing the protected `/services` and `/bookings` endpoints!

---

## Business Rules & Implementation Decisions

1. **Only Authenticated Users Manage Services**: Done via global `JwtAuthGuard` configuration. Public endpoints (`GET /services`, `GET /services/:id`) are bypassable using `@Public()`.
2. **Customers Book Without Authentication**: The `POST /bookings` endpoint is decorated with `@Public()`.
3. **Prevent Duplicate Bookings (Same Service, Date, and Time)**: 
   - *Application Check*: The `BookingsService` queries for active bookings matching the combination.
   - *Database Level Check*: We created a **PostgreSQL Partial Unique Index** on `(serviceId, bookingDate, bookingTime) WHERE status != 'CANCELLED'`. This allows other customers to book a slot that was previously cancelled, while preventing double-bookings for active slots.
4. **Booking Dates Cannot be in the Past**: Enforced in the service layer using string-based YYYY-MM-DD checks against the server local date (offsetting timezone skew).
5. **Cancelled Bookings Cannot be Completed**: Validated on status transitions.

---

## Unit Testing
We have included automated unit tests to verify authentication, service CRUDs, and all business rules.
```bash
# Run unit tests
npm run test
```

---

## Future Scaling Improvements
1. **Queue/Message Broker**: Incorporate BullMQ (Redis-backed) or RabbitMQ to offload booking creation processes. This protects the booking database under heavy traffic surges.
2. **Calendar Scheduling Optimization**: Integrate libraries to manage time ranges and business opening hours (e.g. check slot overlaps, holidays, and employee availability).
3. **Database Indexing**: Create indices on search queries (customerEmail, customerPhone) for high-performance retrieval.
