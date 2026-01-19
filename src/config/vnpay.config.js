// Cấu hình VNPay
// Sử dụng biến môi trường từ .env, fallback về domain production nếu không có
export const vnpayConfig = {
    vnp_TmnCode: process.env.VNP_TMN_CODE,
    vnp_HashSecret: process.env.VNP_HASH_SECRET,
    vnp_Url: process.env.VNP_URL || "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
    vnp_Api: process.env.VNP_API || "https://sandbox.vnpayment.vn/merchant_webapi/api/transaction",
    vnp_ReturnUrl: process.env.VNP_RETURN_URL || "https://api.dh52111411.id.vn/vnpay/vnpay_return",
    vnp_IpnUrl: process.env.VNP_IPN_URL || "https://api.dh52111411.id.vn/vnpay/ipn", // IPN URL cho VNPay
    vnp_FrontendUrl: process.env.VNP_FRONTEND_URL || "https://dh52111411.id.vn"
};

