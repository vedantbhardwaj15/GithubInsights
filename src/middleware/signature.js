const crypto = require('crypto');
/*
 * Verify GitHub webhook signature
 * GitHub signs webhooks with HMAC SHA-256
 */
const verifyGitHubSignature = (req, res, next) => {
    try{
        const signature = req.headers['x-hub-signature-256'];
        const webhookSecret = process.env.GITHUB_WEBHOOK_SECRET;

        if(!signature){
            console.warn('Missing x-hub-sinature-256');
            return res.status(401).json({
                success:false,
                error: 'Unauthorized',
                message: 'Missing signature header'
            });
        }

        if(!webhookSecret) {
            console.error('GITHUB_WEBHOOK_SECRET not configured');
            return res.status(500).json({
                success: false,
                error: 'Configuration Error',
                message: 'Webhook secret not configured'
            });
        }

        if (!signature.startsWith("sha256=")) {
            console.warn('Malformed signature header');
            return res.status(400).json({
                success: false,
                error: "Bad Request",
                message: "Invalid signature format",
            });
        }

        const payload = req.rawBody; 

        if (!payload) {
            console.error('Missing rawBody on request');
            return res.status(500).json({
                success: false,
                error: 'Server Error',
                message: 'Missing raw request body for signature verification',
            });
        }

        const hmac = crypto.createHmac('sha256', webhookSecret);
        hmac.update(payload);
        const expectedSignature = `sha256=${hmac.digest('hex')}`;

        const sigBuffer = Buffer.from(signature);
        const expectedSigBuffer = Buffer.from(expectedSignature);
        
        const isValid = sigBuffer.length === expectedSigBuffer.length && crypto.timingSafeEqual(sigBuffer,expectedSigBuffer);

        if(!isValid){
            console.warn('Invalid Webhook Signature');
            return res.status(401).json({
                success: false,
                error: 'Unauthorized',
                message: 'Invalid signature'
            });
        }

        console.log(`Signature verified successfully for event: ${req.headers['x-github-event'] || 'unknown'}`);
        next();

    }catch(error){
        console.error('Signature verification error:', error);
        return res.status(500).json({
            success: false,
            error: 'Verification error',
            message: 'Failed to verify signature'
        });
    }
};

/**
 * Optional: Skip signature verification for development/testing
 * Use with caution - only for local testing!
 */
const skipSignatureInDev = (req, res, next) => {
  if (process.env.NODE_ENV === 'development' && process.env.SKIP_SIGNATURE_VERIFICATION === 'true') {
    console.warn('Skipping signature verification (development mode)');
    return next();
  }
  
  return verifyGitHubSignature(req, res, next);
};


module.exports = {
    verifyGitHubSignature,
    skipSignatureInDev
};
