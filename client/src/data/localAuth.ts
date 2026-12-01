/**
 * localAuth.ts
 * -----------
 * A localStorage-based auth system used as a fallback when the backend is not running.
 * Works exactly like the real API but stores users in the browser's localStorage.
 *
 * When you connect Supabase and start the backend, AuthContext will automatically
 * use the real API instead — no code changes needed.
 *
 * Data stored:
 *   localStorage["local_users"]   — array of registered users
 *   localStorage["local_session"] — the currently logged-in user (session)
 */

export interface LocalUser {
    id: string;
    firstName: string;
    lastName: string;
    name: string;
    email: string;
    password: string; // plain text — only for local dev, never do this in production
    role: "CUSTOMER" | "ADMIN";
    createdAt: string;
}

const USERS_KEY = "local_users";
const SESSION_KEY = "local_session";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getUsers(): LocalUser[] {
    try {
        return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    } catch {
        return [];
    }
}

function saveUsers(users: LocalUser[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function generateId(): string {
    return `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Strip password before returning user to the app
function sanitize(user: LocalUser): Omit<LocalUser, "password"> {
    const { password, ...safe } = user;
    return safe;
}

// ─── Public API (mirrors authService shape) ───────────────────────────────────

/** Register a new user. Throws if email already exists. */
export function localRegister(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}): Omit<LocalUser, "password"> {
    const users = getUsers();
    const exists = users.find(u => u.email.toLowerCase() === data.email.toLowerCase());
    if (exists) {
        throw Object.assign(new Error("User already exists with this email."), {
            response: { data: { message: "User already exists with this email." } },
        });
    }

    const newUser: LocalUser = {
        id: generateId(),
        firstName: data.firstName,
        lastName: data.lastName,
        name: `${data.firstName} ${data.lastName}`,
        email: data.email,
        password: data.password,
        role: "CUSTOMER",
        createdAt: new Date().toISOString(),
    };

    saveUsers([...users, newUser]);
    saveSession(sanitize(newUser));
    return sanitize(newUser);
}

/** Login. Returns user or throws on wrong credentials. */
export function localLogin(
    email: string,
    password: string
): Omit<LocalUser, "password"> {
    const users = getUsers();
    const user = users.find(
        u =>
            u.email.toLowerCase() === email.toLowerCase() &&
            u.password === password
    );

    if (!user) {
        // Mimics a 401 response so AuthContext treats it as "wrong credentials"
        throw Object.assign(new Error("Invalid email or password."), {
            response: { status: 401, data: { message: "Invalid email or password." } },
        });
    }

    saveSession(sanitize(user));
    return sanitize(user);
}

/** Returns current session user, or null if no session. */
export function localGetMe(): Omit<LocalUser, "password"> | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

/** Save session (called after login/register). */
export function saveSession(user: Omit<LocalUser, "password">): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

/** Clear session (called on logout). */
export function localLogout(): void {
    localStorage.removeItem(SESSION_KEY);
}
