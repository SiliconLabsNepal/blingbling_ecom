const axios = require('axios');
const { CookieJar } = require('tough-cookie');
const { wrapper } = require('axios-cookiejar-support');

const jar = new CookieJar();
const client = wrapper(axios.create({ jar }));

const BASE_URL = 'http://localhost:5001';

async function runTests() {
    console.log('--- Starting Security Tests ---');

    // 1. Get CSRF Token
    let csrfToken;
    try {
        const res = await client.get(`${BASE_URL}/api/csrf-token`);
        console.log('1. GET /api/csrf-token:', res.status);
        csrfToken = res.data.csrfToken;
        console.log('   Token:', csrfToken ? 'Received' : 'Missing');
        if (!csrfToken) throw new Error('No CSRF Token');
    } catch (e) {
        console.error('FAILED to get CSRF Token:', e.message);
        process.exit(1);
    }

    // 2. Test POST without Token (Should Fail)
    try {
        await client.post(`${BASE_URL}/auth/login`, {
            email: 'test@example.com',
            password: 'password'
        });
        console.error('2. POST without token: PASSED (Unexpected - Should have failed)');
    } catch (e) {
        if (e.response && e.response.status === 403) {
            console.log('2. POST without token: BLOCKED (403) - SUCCESS');
        } else {
            console.error('2. POST without token: Unexpected error:', e.message);
        }
    }

    // 3. Test POST with Token (Should Succeed - reach validation/auth logic, not 403)
    try {
        const res = await client.post(`${BASE_URL}/auth/login`, {
            email: 'test@example.com',
            password: 'password'
        }, {
            headers: { 'x-csrf-token': csrfToken }
        });
        // If credentials invalid, it returns 400 or 401, which throws in axios usually unless configured otherwise.
        // If we get here, it succeeded (200). 
        console.log('3. POST with token: Succeeded (200) - SUCCESS');
    } catch (e) {
        if (e.response && (e.response.status === 400 || e.response.status === 401)) {
            console.log(`3. POST with token: REACHED AUTH LOGIC (${e.response.status}) - SUCCESS (Auth failed as expected, but CSRF passed)`);
        } else if (e.response && e.response.status === 403) {
            console.error('3. POST with token: BLOCKED (403) - FAILED');
        } else {
            console.error('3. POST with token: Error:', e.message);
        }
    }

    // 4. Test POST with Invalid Token
    try {
        await client.post(`${BASE_URL}/auth/login`, {
            email: 'test@example.com',
            password: 'password'
        }, {
            headers: { 'x-csrf-token': 'invalid-token' }
        });
        console.error('4. POST with invalid token: PASSED (Unexpected)');
    } catch (e) {
        if (e.response && e.response.status === 403) {
            console.log('4. POST with invalid token: BLOCKED (403) - SUCCESS');
        } else {
            console.error(`4. POST with invalid token: Unexpected status ${e.response?.status}`);
        }
    }

    console.log('--- Verification Complete ---');
}

runTests();
