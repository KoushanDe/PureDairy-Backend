import dotenv from 'dotenv';

dotenv.config();

export interface ISMSProvider {
    sendOTP(phoneNumber: string, code: string): Promise<void>;
}

export class MockSMSProvider implements ISMSProvider {
    async sendOTP(phoneNumber: string, code: string): Promise<void> {
        console.log(`[MOCK-SMS] Sending OTP to ${phoneNumber}: ${code}`);
    }
}

export class MSG91SMSProvider implements ISMSProvider {
    private apiKey: string;
    private templateId: string;

    constructor() {
        this.apiKey = process.env.MSG91_API_KEY || '';
        this.templateId = process.env.MSG91_TEMPLATE_ID || '';

        if (!this.apiKey) {
            console.warn('[MSG91] Warning: MSG91_API_KEY is missing.');
        }
    }

    async sendOTP(phoneNumber: string, code: string): Promise<void> {
        if (!this.apiKey) {
            // Throw error instead of silent failure
            throw new Error('[MSG91] Failed: Missing API Key');
        }

        // Example integration for MSG91 (Adjust URL/Payload as per their latest docs)
        const url = 'https://control.msg91.com/api/v5/otp';
        const params = new URLSearchParams({
            template_id: this.templateId,
            mobile: phoneNumber,
            otp: code
            // Add other required params like 'authkey' usually sent in headers or query
        });

        try {
            const response = await fetch(`${url}?${params.toString()}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'authkey': this.apiKey
                }
            });

            if (!response.ok) {
                const errorBody = await response.text();
                throw new Error(`MSG91 Error (${response.status}): ${errorBody}`);
            }

            const data = await response.json();
            // Redact sensitive data found in response
            // We log only essential status info, avoiding keys/phone numbers if present in response
            console.log(`[MSG91] Response: Status ${response.status}`);
        } catch (error) {
            console.error('[MSG91] Error sending OTP:', error);
            throw error; // Rethrow so caller knows it failed
        }
    }
}

export function getSMSProvider(): ISMSProvider {
    const provider = process.env.SMS_PROVIDER || 'mock';

    if (provider.toLowerCase() === 'msg91') {
        return new MSG91SMSProvider();
    }

    return new MockSMSProvider();
}
