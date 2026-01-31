import { strict as assert } from 'node:assert';

const BASE_URL = 'http://localhost:3000';

type TestResult = { name: string; passed: boolean; error?: string };
const results: TestResult[] = [];

async function runTest(name: string, fn: () => Promise<void>) {
    process.stdout.write(`Testing: ${name}... `);
    try {
        await fn();
        console.log('✅ PASSED');
        results.push({ name, passed: true });
    } catch (error: any) {
        console.log('❌ FAILED');
        console.error('   Error:', error.message);
        results.push({ name, passed: false, error: error.message });
    }
}

async function main() {
    console.log('🚀 Starting Comprehensive API Verification...\n');

    // --- Happy Path ---
    let token = '';
    const phone = '1234567890';
    let otp = '';

    await runTest('Health Check', async () => {
        const res = await fetch(`${BASE_URL}/`);
        if (res.status !== 200) throw new Error(`Status ${res.status}`);
    });

    await runTest('Send OTP (Valid)', async () => {
        const res = await fetch(`${BASE_URL}/api/auth/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone })
        });
        if (res.status !== 200) throw new Error(`Status ${res.status}`);

        const data = await res.json() as any;
        if (!data.debug_code) throw new Error('No debug_code returned (Available in non-prod)');
        otp = data.debug_code;
    });

    await runTest('Verify OTP (Valid)', async () => {
        const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: otp })
        });
        if (res.status !== 200) throw new Error(`Status ${res.status}`);

        const data = await res.json() as any;
        if (!data.token) throw new Error('No token returned');
        token = data.token;
    });

    await runTest('Update Profile (Authenticated)', async () => {
        const res = await fetch(`${BASE_URL}/api/users/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name: 'Test User', age: 35 })
        });
        if (res.status !== 200) throw new Error(`Status ${res.status}`);
    });

    await runTest('Check User Existence (Exists)', async () => {
        const res = await fetch(`${BASE_URL}/api/users/exist?phoneNumber=${encodeURIComponent(phone)}`);
        const data = await res.json() as any;
        if (!data.exists) throw new Error('User should exist');
        if (data.user) throw new Error('User PII leaked!');
    });

    // --- Edge Cases / Negative Tests ---

    await runTest('Send OTP (Invalid Phone)', async () => {
        const res = await fetch(`${BASE_URL}/api/auth/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: '123' }) // Too short
        });
        if (res.status !== 400) throw new Error(`Should fail with 400, got ${res.status}`);
    });

    await runTest('Verify OTP (Wrong Code)', async () => {
        const res = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: '000000' })
        });
        if (res.status !== 401) throw new Error(`Should fail with 401, got ${res.status}`);
    });

    await runTest('Update Profile (Unauthorized)', async () => {
        const res = await fetch(`${BASE_URL}/api/users/profile`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' }, // No Auth header
            body: JSON.stringify({ name: 'Hacker' })
        });
        if (res.status !== 401) throw new Error(`Should fail with 401, got ${res.status}`);
    });

    await runTest('Check User Existence (Non-Existent)', async () => {
        const res = await fetch(`${BASE_URL}/api/users/exist?phoneNumber=9999999999`);
        const data = await res.json() as any;
        if (data.exists) throw new Error('User should not exist');
    });

    // --- Rate Limit Test ---
    await runTest('Rate Limit Check (Send OTP)', async () => {
        // We set limit to 5 per minute. We already sent 1.
        // Let's send 5 more to trigger it.
        let hitLimit = false;
        for (let i = 0; i < 6; i++) {
            const res = await fetch(`${BASE_URL}/api/auth/send-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phoneNumber: '9876543210' })
            });
            if (res.status === 429) {
                hitLimit = true;
                break;
            }
        }
        if (!hitLimit) throw new Error('Rate limit did not trigger (Expected 429)');
    });

    // Summary
    console.log('\n--- Summary ---');
    const passed = results.filter(r => r.passed).length;
    const failed = results.filter(r => !r.passed).length;
    console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);

    if (failed > 0) process.exit(1);
}

main();
