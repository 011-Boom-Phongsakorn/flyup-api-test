# FlyUp API Integration Tests

Playwright API integration tests สำหรับ FlyUps backend

## Prerequisites

- Node.js 18+
- Backend running on `http://localhost:3000`
- PostgreSQL + Redis (ผ่าน Docker Compose)

## Setup

### 1. ติดตั้ง dependencies

```bash
npm install
npx playwright install
```

### 2. สร้าง .env

```bash
cp .env.example .env
```

### 3. Seed test data

รัน SQL script เพื่อสร้าง test users และ test project:

```bash
# ผ่าน Docker
docker exec -i <postgres-container-name> psql -U root -d flyup < scripts/seed-test-data.sql

# หรือตรงๆ ถ้า psql ติดตั้งไว้
psql -h localhost -p 5432 -U root -d flyup -f scripts/seed-test-data.sql
```

Script จะสร้าง:
| Email | Role | Password |
|-------|------|----------|
| test-admin@flyup.com | admin | Test1234! |
| test-pioneer@flyup.com | pioneer | Test1234! |
| test-booster@flyup.com | booster | Test1234! |

### 4. อัปเดต TEST_PROJECT_ID ใน .env

ดู project ID จาก output ของ seed script แล้วใส่ใน `.env`:

```
TEST_PROJECT_ID=<id ที่ได้จาก seed>
```

## รัน Tests

```bash
# รัน test ทั้งหมด
npm test

# รัน test แยกตาม feature
npm run test:auth
npm run test:projects
npm run test:milestones
npm run test:investments
npm run test:meetings
npm run test:notifications
npm run test:complaints
npm run test:admin
npm run test:pioneer
npm run test:chat
npm run test:badges
npm run test:financial
npm run test:webhooks

# เปิด UI mode
npm run test:ui
```

## หมายเหตุ

- **Stripe webhook tests**: valid-signature tests จะ skip อัตโนมัติถ้าไม่ได้ set `STRIPE_WEBHOOK_SECRET`
- **Google OAuth tests**: test แค่ redirect behavior ไม่ต้องการ Google credentials จริง
- **Email verify tests**: test แค่ error cases (invalid token) ไม่ต้อง email จริง
