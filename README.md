# Calendar & Availability Backend

A minimal calendar backend API that supports creating events, listing events within a time range, querying available time slots, and overlap prevention for appointments.

## Tech Stack

- **NestJS** v11 (TypeScript)
- **TypeORM** + **MySQL**
- **Swagger** (API documentation)
- **Luxon** (timezone & datetime handling)
- **class-validator / class-transformer** (validation & DTO)

## Prerequisites

- Node.js >= 18
- MySQL >= 8.0
- npm >= 9

## Installation

### 1. Clone the project

```bash
git clone https://github.com/TaiLe1101/masterbranch_test_be_nest.git
cd masterbranch_test_be_nest
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
NODE_ENV=development
PORT=3000
CORS_ORIGIN=http://localhost:3000

DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=calendar_db
```

> **Note:** The database specified in `DB_DATABASE` must already exist in MySQL. Tables will be auto-created when `NODE_ENV=development` (synchronize = true).

### 4. Create the database in MySQL

```sql
CREATE DATABASE calendar_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 5. Run the application

```bash
# Development (watch mode - auto-restarts on code changes)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The application runs at `http://localhost:3000` by default.

## API Endpoints

Base URL: `/api/v1`

| Method | Endpoint                     | Description                                       |
| ------ | ---------------------------- | ------------------------------------------------- |
| `POST` | `/events`                    | Create a new event                                |
| `GET`  | `/events?ownerId=&from=&to=` | List events overlapping with the given time range |
| `POST` | `/availability/query`        | Query available time slots                        |

### POST /api/v1/events

Creates an event. If `type = APPOINTMENT` and it overlaps with another appointment of the same owner, returns `409 Conflict`.

```json
{
  "title": "Team Meeting",
  "startAt": "2026-03-12T10:00:00Z",
  "endAt": "2026-03-12T11:00:00Z",
  "timezone": "Asia/Ho_Chi_Minh",
  "type": "APPOINTMENT",
  "ownerId": 1,
  "notes": "Optional notes",
  "location": "Room 101",
  "attendees": ["user1@example.com"]
}
```

### GET /api/v1/events

Returns all events that overlap with the specified time range.

```
GET /api/v1/events?ownerId=1&from=2026-03-12T00:00:00Z&to=2026-03-12T23:59:59Z
```

### POST /api/v1/availability/query

Returns available time slots within working hours, excluding times occupied by existing events.

```json
{
  "ownerId": 1,
  "from": "2026-03-12T00:00:00Z",
  "to": "2026-03-12T23:59:59Z",
  "timezone": "Asia/Ho_Chi_Minh",
  "slotDuration": 30,
  "workingHours": { "start": "09:00", "end": "17:00" }
}
```

## Swagger Documentation

Access the Swagger UI when running in development mode:

```
http://localhost:3000/api/swagger
```

## Running Tests

```bash
# Run unit tests
npm run test

# Run tests in watch mode
npm run test:watch

# View test coverage
npm run test:cov
```

## Project Structure

```
src/
├── main.ts                          # Entry point
├── app.module.ts                    # Root module
├── entities/                        # TypeORM entities
│   ├── base.entity.ts
│   └── event.entity.ts
├── enums/
│   └── event-type.enum.ts           # APPOINTMENT | BLOCK
├── filters/
│   └── http-exception.filter.ts     # Global exception filter
├── middlewares/
│   └── error.middleware.ts
├── modules/
│   └── events/
│       ├── events.module.ts
│       ├── events.controller.ts     # POST /events, GET /events
│       ├── events.service.ts        # Business logic
│       ├── events.service.spec.ts   # Unit tests (18 tests)
│       ├── availability.controller.ts # POST /availability/query
│       └── dto/
│           ├── req-create-event.dto.ts
│           ├── req-query-events.dto.ts
│           └── req-availability-query.dto.ts
└── types/
    ├── base-response-type.type.ts
    ├── event-response-type.type.ts
    └── response-api.type.ts         # Standard response { statusCode, message, data }
```
