const crypto = require('crypto');
require('dotenv').config();

const generateSignature = (rawPayload, secret) => {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(rawPayload, 'utf8');
  return `sha256=${hmac.digest('hex')}`;
};

// Example webhook payload as a raw JSON string
const samplePayload = JSON.stringify({
  ref: "refs/heads/main",
  before: "abc123",
  after: "def456",
  forced: false,
  repository: {
    id: 123456,
    name: "test-repo",
    full_name: "testuser/test-repo",
    description: "Test repo",
    private: false,
    default_branch: "main"
  },
  pusher: {
    id: 789,
    name: "testuser",
    login: "testuser",
    email: "test@example.com"
  },
  commits: [
    {
      id: "def456",
      message: "Test commit"
    }
  ]
}, null, 0); // no extra spaces or indentation!

const secret = process.env.GITHUB_WEBHOOK_SECRET || 'your_webhook_secret_here';
const signature = generateSignature(samplePayload, secret);

console.log('\nGenerated Signature for Testing:\n');
console.log('Webhook Secret:', secret);
console.log('\nSignature Header:');
console.log(`x-hub-signature-256: ${signature}`);
console.log('\nPayload:');
console.log(samplePayload);

module.exports = { generateSignature };
