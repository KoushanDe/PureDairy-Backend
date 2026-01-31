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
            console.error('[MSG91] Failed: Missing API Key');
            return;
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

            const data = await response.json();
            console.log(`[MSG91] Response:`, data);
        } catch (error) {
            console.error('[MSG91] Error sending OTP:', error);
            throw new Error('Failed to send OTP via MSG91');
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
