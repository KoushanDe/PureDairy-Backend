import { strict as assert } from 'node:assert';

const BASE_URL = 'http://localhost:3000';

async function main() {
    console.log('Starting API Verification...');

    try {
        // 1. Health Check
        console.log('\n--- 1. Health Check ---');
        const healthRes = await fetch(`${BASE_URL}/`);
        console.log('Status:', healthRes.status);
        const healthData = await healthRes.json();
        console.log('Response:', healthData);

        if (healthRes.status !== 200) throw new Error('Health check failed');

        // 2. Send OTP
        console.log('\n--- 2. Send OTP ---');
        const phone = '1234567890';
        const sendOtpRes = await fetch(`${BASE_URL}/api/auth/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone })
        });
        console.log('Status:', sendOtpRes.status);
        const sendOtpData = await sendOtpRes.json() as any;
        console.log('Response:', sendOtpData);

        const otp = sendOtpData.debug_code;
        if (!otp) throw new Error('No debug_code returned');

        // 3. Verify OTP
        console.log('\n--- 3. Verify OTP ---');
        const verifyRes = await fetch(`${BASE_URL}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: otp })
        });
        console.log('Status:', verifyRes.status);
        const verifyData = await verifyRes.json() as any;
        console.log('Response:', verifyData);

        const token = verifyData.token;
        if (!token) throw new Error('No token returned');

        // 4. Update Profile
        console.log('\n--- 4. Update Profile ---');
        const profileRes = await fetch(`${BASE_URL}/api/users/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ name: 'Verification User', age: 30 })
        });
        console.log('Status:', profileRes.status);
        const profileData = await profileRes.json();
        console.log('Response:', profileData);

        // 5. Check Existence
        console.log('\n--- 5. Check Existence ---');
        const existRes = await fetch(`${BASE_URL}/api/users/exist?phoneNumber=${phone}`);
        console.log('Status:', existRes.status);
        const existData = await existRes.json();
        console.log('Response:', existData);

        console.log('\n✅ Verification Complete: All endpoints reachable.');
    } catch (error) {
        console.error('\n❌ Verification Failed:', error);
        process.exit(1);
    }
}

main();
