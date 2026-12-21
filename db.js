const fs = require('fs');
const path = require('path');
const { createClient } = require('@libsql/client');

const tursoUrl = process.env.TURSO_DATABASE_URL;
const tursoToken = process.env.TURSO_AUTH_TOKEN;
const isTurso = Boolean(tursoUrl);

let dbUrl = tursoUrl;
if (!dbUrl) {
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
    dbUrl = `file:${path.join(dataDir, 'finance.db')}`;
}

const client = createClient({
    url: dbUrl,
    authToken: tursoToken || undefined
});

async function initDatabase() {
    await client.execute(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
    `);

    await client.execute(`
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
    `);

    await client.execute(`
        CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL DEFAULT '',
            type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
            amount REAL NOT NULL CHECK (amount > 0),
            category TEXT NOT NULL,
            date TEXT NOT NULL,
            comment TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        )
    `);

    // Миграция для существующей таблицы без колонки user_id
    const columnsResult = await client.execute('PRAGMA table_info(transactions)');
    const hasUserId = columnsResult.rows.some(col => col.name === 'user_id');
    if (!hasUserId) {
        await client.execute(`
            ALTER TABLE transactions ADD COLUMN user_id TEXT NOT NULL DEFAULT ''
        `);
    }

    await client.execute(`
        CREATE INDEX IF NOT EXISTS idx_transactions_user_date
        ON transactions(user_id, date DESC)
    `);
}

module.exports = {
    client,
    initDatabase,
    isTurso
};
