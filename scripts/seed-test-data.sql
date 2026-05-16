-- ============================================================
-- FlyUp API Test Seed Script
-- ใช้สำหรับสร้าง test data ก่อนรัน integration tests
--
-- รันด้วย:
--   psql -h localhost -p 5432 -U root -d flyup -f scripts/seed-test-data.sql
-- หรือผ่าน Docker:
--   docker exec -i <postgres-container> psql -U root -d flyup < scripts/seed-test-data.sql
--
-- Test password สำหรับทุก account: Test1234!
-- ============================================================

BEGIN;

-- ─── 1. Test Users ────────────────────────────────────────────────────────────
-- bcrypt hash ของ "Test1234!" (cost=10)

-- Admin
INSERT INTO users (
    email, password_hash, has_password,
    first_name, last_name, phone,
    role, status, email_verified_at,
    created_at, updated_at
)
SELECT
    'test-admin@flyup.com',
    '$2a$10$q3b3QebE7vmerEJNWbbdreYz6Q3y/Gx8sH7Bozol4WS7Mk5yhO7M.',
    true, 'Admin', 'Test', '0800000001',
    'admin', 'active', NOW(), NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'test-admin@flyup.com' AND deleted_at IS NULL
);

-- Pioneer
INSERT INTO users (
    email, password_hash, has_password,
    first_name, last_name, phone,
    role, status, email_verified_at,
    created_at, updated_at
)
SELECT
    'test-pioneer@flyup.com',
    '$2a$10$q3b3QebE7vmerEJNWbbdreYz6Q3y/Gx8sH7Bozol4WS7Mk5yhO7M.',
    true, 'Pioneer', 'Test', '0800000002',
    'pioneer', 'active', NOW(), NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'test-pioneer@flyup.com' AND deleted_at IS NULL
);

-- Booster
INSERT INTO users (
    email, password_hash, has_password,
    first_name, last_name, phone,
    role, status, email_verified_at,
    created_at, updated_at
)
SELECT
    'test-booster@flyup.com',
    '$2a$10$q3b3QebE7vmerEJNWbbdreYz6Q3y/Gx8sH7Bozol4WS7Mk5yhO7M.',
    true, 'Booster', 'Test', '0800000003',
    'booster', 'active', NOW(), NOW(), NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE email = 'test-booster@flyup.com' AND deleted_at IS NULL
);

-- ─── 2. อัปเดต users ที่มีอยู่แล้ว ให้ login ได้ ─────────────────────────────

UPDATE users SET
    password_hash     = '$2a$10$q3b3QebE7vmerEJNWbbdreYz6Q3y/Gx8sH7Bozol4WS7Mk5yhO7M.',
    has_password      = true,
    status            = 'active',
    email_verified_at = COALESCE(email_verified_at, NOW()),
    updated_at        = NOW()
WHERE email IN ('test-admin@flyup.com', 'test-pioneer@flyup.com', 'test-booster@flyup.com')
  AND deleted_at IS NULL;

-- ─── 3. Bank Account สำหรับ Pioneer ─────────────────────────────────────────

INSERT INTO bank_accounts (user_id, bank_name, account_name, account_number, is_default, created_at, updated_at)
SELECT
    u.id,
    'ธนาคารกสิกรไทย (KBANK)',
    'Pioneer Test',
    '0000000001',
    true,
    NOW(), NOW()
FROM users u
WHERE u.email = 'test-pioneer@flyup.com'
  AND u.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM bank_accounts b
      WHERE b.user_id = u.id AND b.deleted_at IS NULL
  );

-- ─── 4. Bank Account สำหรับ Booster ──────────────────────────────────────────

INSERT INTO bank_accounts (user_id, bank_name, account_name, account_number, is_default, created_at, updated_at)
SELECT
    u.id,
    'ธนาคารไทยพาณิชย์ (SCB)',
    'Booster Test',
    '0000000002',
    true,
    NOW(), NOW()
FROM users u
WHERE u.email = 'test-booster@flyup.com'
  AND u.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM bank_accounts b
      WHERE b.user_id = u.id AND b.deleted_at IS NULL
  );

-- ─── 5. University Domain สำหรับ test-pioneer (flyup.com) ───────────────────

INSERT INTO universities (name_th, name_en, province, created_at, updated_at)
SELECT 'FlyUp Test University', 'FlyUp Test University', 'Bangkok', NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM universities WHERE name_en = 'FlyUp Test University');

INSERT INTO university_domains (university_id, domain, is_active, created_at, updated_at)
SELECT
    (SELECT id FROM universities WHERE name_en = 'FlyUp Test University'),
    'flyup.com',
    true,
    NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM university_domains WHERE domain = 'flyup.com');

-- ─── 6. ID Card + Student Card Verification สำหรับ Pioneer ──────────────────

INSERT INTO id_card_verifications (user_id, status, created_at, updated_at)
SELECT u.id, 'approved', NOW(), NOW()
FROM users u
WHERE u.email = 'test-pioneer@flyup.com' AND u.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM id_card_verifications v WHERE v.user_id = u.id
  );

INSERT INTO student_card_verifications (user_id, status, created_at, updated_at)
SELECT u.id, 'approved', NOW(), NOW()
FROM users u
WHERE u.email = 'test-pioneer@flyup.com' AND u.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM student_card_verifications v WHERE v.user_id = u.id
  );

-- ─── 7. Project Category ─────────────────────────────────────────────────────

INSERT INTO project_categories (name)
SELECT 'เทคโนโลยี'
WHERE NOT EXISTS (SELECT 1 FROM project_categories WHERE name = 'เทคโนโลยี');

-- ─── 6. Test Project (state=funding) ─────────────────────────────────────────

INSERT INTO projects (
    owner_user_id, category_id, title, slug,
    state, funding_goal, current_funding,
    created_at, updated_at
)
SELECT
    u.id,
    (SELECT id FROM project_categories LIMIT 1),
    'Test Project สำหรับ Integration Tests',
    'test-project-integration',
    'funding',
    500000,
    0,
    NOW(), NOW()
FROM users u
WHERE u.email = 'test-pioneer@flyup.com'
  AND u.deleted_at IS NULL
  AND NOT EXISTS (
      SELECT 1 FROM projects p
      WHERE p.slug = 'test-project-integration' AND p.deleted_at IS NULL
  );

-- ─── 7. แก้ duplicate slug ────────────────────────────────────────────────────

UPDATE projects
SET slug = 'untitled-project-' || id
WHERE (slug IS NULL OR slug = '')
  AND deleted_at IS NULL;

COMMIT;

-- ─── สรุป ─────────────────────────────────────────────────────────────────────

SELECT 'TEST USERS' AS section, email, role, status,
       email_verified_at IS NOT NULL AS email_verified,
       has_password
FROM users
WHERE email LIKE 'test-%@flyup.com' AND deleted_at IS NULL
ORDER BY role;

SELECT 'TEST PROJECT' AS section, p.id, p.slug, p.state
FROM projects p
WHERE p.slug = 'test-project-integration' AND p.deleted_at IS NULL;
