-- =============================================
-- Verification Queries
-- =============================================

SELECT 'Database tables:' as info;
SHOW TABLES;

SELECT 'Test table count:', COUNT(*) FROM `Test`;
SELECT 'Users count:', COUNT(*) FROM `Users`;
SELECT 'Products count:', COUNT(*) FROM `Products`;
SELECT 'Orders count:', COUNT(*) FROM `Orders`;

-- =============================================
-- DATABASE USER CREATION (ALTERNATIVE METHOD)
-- If you prefer to create the user separately, run these commands:
-- =============================================

/*
-- Step 1: Connect as root/admin to MySQL/MariaDB
mariadb -u root -p

-- Step 2: Run this to create a test user and database
CREATE DATABASE IF NOT EXISTS test_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (replace 'YourSecurePassword' with your desired password)
CREATE USER IF NOT EXISTS 'testuser'@'localhost' IDENTIFIED BY 'YourSecurePassword';
CREATE USER IF NOT EXISTS 'testuser'@'%' IDENTIFIED BY 'YourSecurePassword';

-- Grant privileges for CRUD operations only
GRANT SELECT, INSERT, UPDATE, DELETE ON test_db.* TO 'testuser'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON test_db.* TO 'testuser'@'%';

-- Apply changes
FLUSH PRIVILEGES;

-- Verify the user exists
SELECT User, Host FROM mysql.user WHERE User = 'testuser';
*/

-- =============================================
-- IMPORTANT: DATABASE CONNECTION SETUP GUIDE
-- =============================================
--
-- After running init_test_db.sql, configure your .env file:
--
-- For MariaDB (default port 3306):
-- DB_USER=testuser
-- DB_PASSWORD=YourSecurePassword
-- DB_SERVER=localhost
-- DB_PORT=3306
-- DB_DATABASE=test_db
-- DB_TYPE=MARIADB
--
-- OR for SQL Server (if also testing MSSQL):
-- DB_USER=your_sql_user
-- DB_PASSWORD=your_sql_password  
-- DB_SERVER=localhost
-- DB_PORT=1433
-- DB_DATABASE=testdb
-- DB_TYPE=MSSQL
-- DB_TRUST_CERT=true  // Only if using SSL certificates