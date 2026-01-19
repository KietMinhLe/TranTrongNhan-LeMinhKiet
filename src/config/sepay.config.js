// Cấu hình SePay
// Ưu tiên sử dụng biến môi trường từ .env
// Nếu không có thì fallback về domain production
// Để chuyển sang production: Tạo file .env với SEPAY_ENV=production và các thông tin merchant

const frontendUrl = process.env.SEPAY_FRONTEND_URL || process.env.FRONTEND_URL || process.env.NGROK_URL || process.env.SEPAY_NGROK_URL || "https://dh52111411.id.vn";
const backendUrl = process.env.BACKEND_URL || process.env.API_URL || "https://api.dh52111411.id.vn";

// Hàm validate và sanitize URL
const validateUrl = (url) => {
    if (!url) return null;
    try {
        const urlObj = new URL(url);
        // Đảm bảo URL hợp lệ và là HTTPS (hoặc HTTP cho localhost)
        if (urlObj.protocol !== 'https:' && urlObj.protocol !== 'http:') {
            console.warn(`Invalid URL protocol: ${url}`);
            return null;
        }
        return urlObj.toString().replace(/\/$/, ''); // Loại bỏ trailing slash
    } catch (error) {
        console.error(`Invalid URL format: ${url}`, error);
        return null;
    }
};

// Validate và sanitize URLs
const validatedFrontendUrl = validateUrl(frontendUrl) || frontendUrl;
const validatedBackendUrl = validateUrl(backendUrl) || backendUrl;

// Cấu hình SePay
// Sử dụng SEPAY_RETURN_URL từ env nếu có, nếu không thì dùng backend URL
const sepayEnv = process.env.SEPAY_ENV || "sandbox"; // sandbox hoặc production

export const sepayConfig = {
    // Production: Lấy từ .env (SEPAY_MERCHANT_ID, SEPAY_SECRET_KEY)
    // Sandbox: Fallback về giá trị test
    merchant_id: process.env.SEPAY_MERCHANT_ID,
    secret_key: process.env.SEPAY_SECRET_KEY,
    env: sepayEnv, // sandbox hoặc production
    frontend_url: validatedFrontendUrl, // Website bán sách
    backend_url: validatedBackendUrl, // Backend API
    return_url: process.env.SEPAY_RETURN_URL || `${validatedBackendUrl}/sepay/return`, // Return URL trỏ về backend
    webhook_url: `${validatedBackendUrl}/ipn` // Webhook URL trỏ về backend
};

// Helper function để tạo redirect URL an toàn
export const createRedirectUrl = (path, params = {}) => {
    try {
        const baseUrl = sepayConfig.frontend_url;

        // Đảm bảo path bắt đầu bằng /
        const normalizedPath = path.startsWith('/') ? path : `/${path}`;

        // Tạo URL đúng cách
        const url = new URL(normalizedPath, baseUrl);

        // Thêm query params
        Object.keys(params).forEach(key => {
            if (params[key] !== null && params[key] !== undefined) {
                url.searchParams.append(key, params[key].toString());
            }
        });

        const finalUrl = url.toString();
        console.log('Creating redirect URL:', finalUrl);
        return finalUrl;
    } catch (error) {
        console.error('Error creating redirect URL:', error);
        console.error('Base URL:', sepayConfig.frontend_url);
        console.error('Path:', path);
        // Fallback URL - đảm bảo có / ở đầu
        const normalizedPath = path.startsWith('/') ? path : `/${path}`;
        const fallbackUrl = `${sepayConfig.frontend_url}${normalizedPath}`;
        // Thêm query params vào fallback URL
        const queryString = Object.keys(params)
            .filter(key => params[key] !== null && params[key] !== undefined)
            .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key].toString())}`)
            .join('&');
        return queryString ? `${fallbackUrl}?${queryString}` : fallbackUrl;
    }
};

// Log để kiểm tra môi trường
console.log('SePay Config initialized:');
if (sepayEnv === 'production') {
    console.log('✅ SePay: Đang sử dụng PRODUCTION');
    console.log('   - Merchant ID:', sepayConfig.merchant_id);
    console.log('   - Environment:', sepayConfig.env);
} else {
    console.log('⚠️  SePay: Đang sử dụng SANDBOX (test)');
    console.log('   - Để chuyển sang production, tạo file .env với:');
    console.log('     SEPAY_ENV=production');
    console.log('     SEPAY_MERCHANT_ID=<your_production_merchant_id>');
    console.log('     SEPAY_SECRET_KEY=<your_production_secret_key>');
}
console.log('- Frontend URL:', sepayConfig.frontend_url);
console.log('- Backend URL:', sepayConfig.backend_url);
console.log('- Return URL:', sepayConfig.return_url);
console.log('- Webhook URL:', sepayConfig.webhook_url);
