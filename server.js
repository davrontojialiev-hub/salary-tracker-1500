require('dotenv').config();
const path = require('path');
const express = require('express');
const crypto = require('crypto');
const { client, initDatabase, isTurso } = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 8123;
const SESSION_COOKIE = 'fintrack_session';
const SESSION_TTL_DAYS = 7;

app.use(express.json());
app.use(express.static(__dirname));

let server;
let initPromise = null;

function ensureInitialized() {
    if (!initPromise) {
        initPromise = initDatabase().catch(err => {
            initPromise = null;
            throw err;
        });
    }
    return initPromise;
}

app.use('/api', async (req, res, next) => {
    try {
        await ensureInitialized();
        next();
    } catch (error) {
        console.error('Ошибка инициализации базы данных:', error);
        res.status(500).json({ error: 'Ошибка подключения к базе данных' });
    }
});

// ==========================================
// Утилиты авторизации и сессий
// ==========================================
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
    const [salt, keyHex] = String(storedHash).split(':');
    if (!salt || !keyHex) return false;
    const keyBuffer = Buffer.from(keyHex, 'hex');
    const derivedBuffer = crypto.scryptSync(password, salt, 64);
    if (keyBuffer.length !== derivedBuffer.length) return false;
    return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;
    cookieHeader.split(';').forEach(part => {
        const idx = part.indexOf('=');
        if (idx > -1) {
            const name = part.slice(0, idx).trim();
            const val = decodeURIComponent(part.slice(idx + 1).trim());
            cookies[name] = val;
        }
    });
    return cookies;
}

function setSessionCookie(res, token) {
    const maxAge = SESSION_TTL_DAYS * 24 * 60 * 60;
    const secureFlag = process.env.VERCEL ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${maxAge}; SameSite=Lax${secureFlag}`
    );
}

function clearSessionCookie(res) {
    const secureFlag = process.env.VERCEL ? '; Secure' : '';
    res.setHeader(
        'Set-Cookie',
        `${SESSION_COOKIE}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`
    );
}

async function createSession(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
        .toISOString()
        .replace('T', ' ')
        .slice(0, 19);

    await client.execute({
        sql: 'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
        args: [token, userId, expiresAt]
    });
    return token;
}

async function getAuthenticatedUser(req) {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (!token) return null;

    const result = await client.execute({
        sql: `
            SELECT u.id, u.name, u.email
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token = ? AND s.expires_at > datetime('now')
        `,
        args: [token]
    });

    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
        id: String(row.id),
        name: row.name,
        email: row.email,
        token
    };
}

async function requireAuth(req, res, next) {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ error: 'Требуется авторизация' });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error('Ошибка проверки авторизации:', error);
        res.status(500).json({ error: 'Ошибка проверки авторизации' });
    }
}

// ==========================================
// Маршруты авторизации
// ==========================================
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        const cleanName = typeof name === 'string' ? name.trim() : '';
        const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const rawPassword = typeof password === 'string' ? password : '';

        if (cleanName.length < 2) {
            return res.status(400).json({ error: 'Имя должно содержать минимум 2 символа' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ error: 'Введите корректный email' });
        }
        if (rawPassword.length < 6) {
            return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
        }

        const existing = await client.execute({
            sql: 'SELECT id FROM users WHERE email = ?',
            args: [cleanEmail]
        });
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован' });
        }

        const userId = `usr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
        const passwordHash = hashPassword(rawPassword);

        await client.execute({
            sql: 'INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)',
            args: [userId, cleanName, cleanEmail, passwordHash]
        });

        const token = await createSession(userId);
        setSessionCookie(res, token);

        res.status(201).json({
            user: { id: userId, name: cleanName, email: cleanEmail }
        });
    } catch (error) {
        console.error('Ошибка регистрации:', error);
        res.status(500).json({ error: 'Не удалось зарегистрировать пользователя' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const rawPassword = typeof password === 'string' ? password : '';

        if (!cleanEmail || !rawPassword) {
            return res.status(400).json({ error: 'Введите email и пароль' });
        }

        const result = await client.execute({
            sql: 'SELECT id, name, email, password_hash FROM users WHERE email = ?',
            args: [cleanEmail]
        });

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const userRow = result.rows[0];
        if (!verifyPassword(rawPassword, userRow.password_hash)) {
            return res.status(401).json({ error: 'Неверный email или пароль' });
        }

        const token = await createSession(String(userRow.id));
        setSessionCookie(res, token);

        res.json({
            user: {
                id: String(userRow.id),
                name: userRow.name,
                email: userRow.email
            }
        });
    } catch (error) {
        console.error('Ошибка входа:', error);
        res.status(500).json({ error: 'Не удалось выполнить вход' });
    }
});

app.post('/api/auth/logout', async (req, res) => {
    try {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies[SESSION_COOKIE];
        if (token) {
            await client.execute({
                sql: 'DELETE FROM sessions WHERE token = ?',
                args: [token]
            });
        }
        clearSessionCookie(res);
        res.json({ ok: true });
    } catch (error) {
        console.error('Ошибка выхода:', error);
        clearSessionCookie(res);
        res.json({ ok: true });
    }
});

app.get('/api/auth/me', async (req, res) => {
    try {
        const user = await getAuthenticatedUser(req);
        if (!user) {
            return res.status(401).json({ error: 'Не авторизован' });
        }
        res.json({
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error('Ошибка проверки сессии:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

// ==========================================
// Проверка состояния сервера и БД
// ==========================================
app.get('/api/health', async (req, res) => {
    try {
        await client.execute('SELECT 1');
        res.json({
            status: 'ok',
            database: isTurso ? 'turso' : 'local-sqlite'
        });
    } catch (error) {
        res.status(500).json({ status: 'error', error: error.message });
    }
});

// ==========================================
// Транзакции (только для авторизованного пользователя)
// ==========================================
app.get('/api/transactions', requireAuth, async (req, res) => {
    try {
        const result = await client.execute({
            sql: `
                SELECT id, type, amount, category, date, comment, created_at
                FROM transactions
                WHERE user_id = ?
                ORDER BY date DESC, created_at DESC, id DESC
            `,
            args: [req.user.id]
        });

        const transactions = result.rows.map(row => ({
            id: String(row.id),
            type: row.type,
            amount: Number(row.amount),
            category: row.category,
            date: row.date,
            comment: row.comment || '',
            created_at: row.created_at
        }));

        const totalIncome = transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        const totalExpense = transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        res.json({
            transactions,
            summary: {
                totalIncome,
                totalExpense,
                balance: totalIncome - totalExpense
            }
        });
    } catch (error) {
        console.error('Ошибка при получении транзакций:', error);
        res.status(500).json({ error: 'Не удалось получить список транзакций' });
    }
});

app.post('/api/transactions', requireAuth, async (req, res) => {
    try {
        const { type, amount, category, date, comment } = req.body || {};

        if (type !== 'income' && type !== 'expense') {
            return res.status(400).json({ error: 'Некорректный тип операции (ожидается income или expense)' });
        }

        const parsedAmount = Number(amount);
        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ error: 'Сумма должна быть положительным числом' });
        }

        if (typeof category !== 'string' || category.trim().length === 0) {
            return res.status(400).json({ error: 'Категория обязательна' });
        }

        if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return res.status(400).json({ error: 'Дата должна быть в формате YYYY-MM-DD' });
        }

        const safeComment = typeof comment === 'string' ? comment.trim().slice(0, 200) : '';
        const id = `${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

        await client.execute({
            sql: `
                INSERT INTO transactions (id, user_id, type, amount, category, date, comment)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `,
            args: [id, req.user.id, type, parsedAmount, category.trim(), date, safeComment]
        });

        const createdResult = await client.execute({
            sql: `
                SELECT id, type, amount, category, date, comment, created_at
                FROM transactions
                WHERE id = ? AND user_id = ?
            `,
            args: [id, req.user.id]
        });

        const row = createdResult.rows[0];
        res.status(201).json({
            id: String(row.id),
            type: row.type,
            amount: Number(row.amount),
            category: row.category,
            date: row.date,
            comment: row.comment || '',
            created_at: row.created_at
        });
    } catch (error) {
        console.error('Ошибка при создании транзакции:', error);
        res.status(500).json({ error: 'Не удалось сохранить транзакцию' });
    }
});

app.delete('/api/transactions/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const result = await client.execute({
            sql: 'DELETE FROM transactions WHERE id = ? AND user_id = ?',
            args: [id, req.user.id]
        });

        if (result.rowsAffected === 0) {
            return res.status(404).json({ error: 'Транзакция не найдена' });
        }
        res.json({ deleted: true, id });
    } catch (error) {
        console.error('Ошибка при удалении транзакции:', error);
        res.status(500).json({ error: 'Не удалось удалить транзакцию' });
    }
});

async function startServer() {
    try {
        await ensureInitialized();
        server = app.listen(PORT, () => {
            const dbMode = isTurso ? 'Turso (libSQL)' : 'Local SQLite (data/finance.db)';
            console.log(`FinTrack server running at http://localhost:${PORT} [${dbMode}]`);
        });
    } catch (error) {
        console.error('Ошибка инициализации базы данных:', error);
        process.exit(1);
    }
}

function shutdown() {
    if (server) {
        server.close(() => {
            client.close();
            process.exit(0);
        });
    } else {
        client.close();
        process.exit(0);
    }
}

if (require.main === module) {
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    startServer();
}

module.exports = app;
