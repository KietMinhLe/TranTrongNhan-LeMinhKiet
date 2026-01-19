import crypto from 'crypto';
import qs from 'qs';
import axios from 'axios';
import { vnpayConfig } from '../config/vnpay.config.js';
import prisma from '../config/db.js';
import { sendOrderStatusUpdateEmail } from '../services/email.service.js';

// Hàm sắp xếp object theo key (giống code demo VNPay)
function sortObject(obj) {
    let sorted = {};
    let str = [];
    let key;
    for (key in obj) {
        if (obj.hasOwnProperty(key)) {
            str.push(encodeURIComponent(key));
        }
    }
    str.sort();
    for (key = 0; key < str.length; key++) {
        // Decode key để lấy key gốc từ object
        const originalKey = decodeURIComponent(str[key]);
        const value = obj[originalKey];
        sorted[str[key]] = encodeURIComponent(String(value)).replace(/%20/g, "+");
    }
    return sorted;
}

function formatDateTime(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}${month}${day}${hours}${minutes}${seconds}`;
}

function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}${minutes}${seconds}`;
}

// Tạo URL thanh toán VNPay
export const createPaymentUrl = async (req, res) => {
    try {
        process.env.TZ = 'Asia/Ho_Chi_Minh';

        const date = new Date();
        const createDate = formatDateTime(date);

        const ipAddr = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            (req.connection?.socket ? req.connection.socket.remoteAddress : null) ||
            '127.0.0.1';

        const { amount, orderId, orderInfo, bankCode, language } = req.body;

        if (!amount || !orderId) {
            return res.status(400).json({
                message: "Thiếu thông tin: amount và orderId là bắt buộc",
                success: false
            });
        }

        const tmnCode = vnpayConfig.vnp_TmnCode;
        const secretKey = vnpayConfig.vnp_HashSecret;
        const vnpUrl = vnpayConfig.vnp_Url;
        const returnUrl = vnpayConfig.vnp_ReturnUrl;

        const locale = language || 'vn';
        const currCode = 'VND';

        let vnp_Params = {};
        vnp_Params['vnp_Version'] = '2.1.0';
        vnp_Params['vnp_Command'] = 'pay';
        vnp_Params['vnp_TmnCode'] = tmnCode;
        vnp_Params['vnp_Locale'] = locale;
        vnp_Params['vnp_CurrCode'] = currCode;
        vnp_Params['vnp_TxnRef'] = orderId;
        vnp_Params['vnp_OrderInfo'] = orderInfo || `Thanh toan cho ma GD:${orderId}`;
        vnp_Params['vnp_OrderType'] = 'other';
        vnp_Params['vnp_Amount'] = Math.round(amount * 100);
        vnp_Params['vnp_ReturnUrl'] = returnUrl;
        vnp_Params['vnp_IpAddr'] = ipAddr;
        vnp_Params['vnp_CreateDate'] = createDate;

        if (bankCode && bankCode !== '') {
            vnp_Params['vnp_BankCode'] = bankCode;
        }

        vnp_Params = sortObject(vnp_Params);

        const signData = qs.stringify(vnp_Params, { encode: false });
        const hmac = crypto.createHmac("sha512", secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");
        vnp_Params['vnp_SecureHash'] = signed;
        const paymentUrl = vnpUrl + '?' + qs.stringify(vnp_Params, { encode: false });

        return res.status(200).json({
            message: "Tạo URL thanh toán thành công",
            success: true,
            data: {
                paymentUrl: paymentUrl,
                orderId: orderId
            }
        });
    } catch (error) {
        console.error('Error creating payment URL:', error);
        return res.status(500).json({
            message: "Lỗi server khi tạo URL thanh toán",
            success: false,
            error: error.message
        });
    }
};

// Xử lý kết quả trả về từ VNPay (Return URL)
export const vnpayReturn = async (req, res) => {
    try {
        let vnp_Params = { ...req.query };
        const secureHash = vnp_Params['vnp_SecureHash'];

        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];

        vnp_Params = sortObject(vnp_Params);

        const secretKey = vnpayConfig.vnp_HashSecret;
        const signData = qs.stringify(vnp_Params, { encode: false });
        const hmac = crypto.createHmac("sha512", secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");

        const orderId = vnp_Params['vnp_TxnRef'];
        const responseCode = vnp_Params['vnp_ResponseCode'];
        const transactionNo = vnp_Params['vnp_TransactionNo'];
        const amount = vnp_Params['vnp_Amount'] ? parseInt(vnp_Params['vnp_Amount']) / 100 : 0;

        if (secureHash === signed) {
            // Tìm đơn hàng trong database
            let donHang = null;
            try {
                // Thử tìm bằng don_hang_id trước (nếu orderId là số)
                const orderIdNum = parseInt(orderId);
                if (!isNaN(orderIdNum)) {
                    donHang = await prisma.donhang.findUnique({
                        where: { don_hang_id: orderIdNum }
                    });
                }

                // Nếu không tìm thấy, thử tìm bằng ma_don_hang
                if (!donHang) {
                    donHang = await prisma.donhang.findFirst({
                        where: {
                            OR: [
                                { ma_don_hang: orderId },
                                { ma_don_hang: orderId.toString() }
                            ]
                        }
                    });
                }

                if (donHang) {
                    console.log(`VNPay Return - Found order: ID=${donHang.don_hang_id}, Ma=${donHang.ma_don_hang}, Status=${donHang.trang_thai}`);
                } else {
                    console.error(`VNPay Return - Order not found: orderId=${orderId}`);
                }
            } catch (dbError) {
                console.error('Error finding order:', dbError);
                console.error('Error stack:', dbError.stack);
            }

            const frontendUrl = vnpayConfig.vnp_FrontendUrl;

            if (responseCode === '00') {
                // Thanh toán thành công - CHỈ cập nhật nếu:
                // 1. Có transaction number hợp lệ (khác 0, không rỗng)
                // 2. Amount khớp với đơn hàng
                // 3. Đơn hàng vẫn ở trạng thái "Chờ thanh toán"
                const hasValidTransaction = transactionNo && transactionNo !== '0' && transactionNo.trim() !== '';
                const orderAmount = donHang ? parseFloat(donHang.tong_tien) : 0;
                const amountMatches = Math.abs(amount - orderAmount) < 0.01;

                console.log(`VNPay Return - Processing payment success for order ${orderId}:`);
                console.log(`  - Transaction No: ${transactionNo}, Valid: ${hasValidTransaction}`);
                console.log(`  - Amount: ${amount}, Order Amount: ${orderAmount}, Matches: ${amountMatches}`);
                console.log(`  - Order found: ${!!donHang}, Current status: ${donHang?.trang_thai}`);

                if (hasValidTransaction && amountMatches && donHang) {
                    try {
                        // Double-check: Kiểm tra lại trạng thái trước khi cập nhật
                        const currentOrder = await prisma.donhang.findUnique({
                            where: { don_hang_id: donHang.don_hang_id },
                            select: { trang_thai: true }
                        });

                        console.log(`VNPay Return - Current order status from DB: ${currentOrder?.trang_thai}`);

                        // Cập nhật nếu đơn hàng vẫn ở trạng thái "Chờ thanh toán" hoặc chưa được xác nhận
                        if (currentOrder && (currentOrder.trang_thai === 'Chờ thanh toán' || currentOrder.trang_thai === 'Chờ xác nhận')) {
                            // Cập nhật trạng thái đơn hàng
                            const updatedOrder = await prisma.donhang.update({
                                where: { don_hang_id: donHang.don_hang_id },
                                data: {
                                    trang_thai: 'Đã xác nhận',
                                    ngay_cap_nhat: new Date()
                                }
                            });
                            console.log(`✅ VNPay Return - Order ${orderId} (${updatedOrder.ma_don_hang}) successfully updated to "Đã xác nhận" (Transaction: ${transactionNo})`);

                            // Trừ số lượng tồn kho của sách trong đơn hàng
                            try {
                                const orderWithDetails = await prisma.donhang.findUnique({
                                    where: { don_hang_id: donHang.don_hang_id },
                                    include: {
                                        chitietdonhang: true
                                    }
                                });

                                if (orderWithDetails && orderWithDetails.chitietdonhang) {
                                    await Promise.all(
                                        orderWithDetails.chitietdonhang.map(async (item) => {
                                            const sach = await prisma.sach.findUnique({
                                                where: { sach_id: item.sach_id },
                                                select: { so_luong: true }
                                            });

                                            if (sach) {
                                                const soLuongMoi = Math.max(0, sach.so_luong - item.so_luong);
                                                await prisma.sach.update({
                                                    where: { sach_id: item.sach_id },
                                                    data: { so_luong: soLuongMoi }
                                                });
                                                console.log(`VNPay Return - Đã trừ ${item.so_luong} sách ${item.sach_id} khỏi kho (số lượng còn lại: ${soLuongMoi})`);
                                            }
                                        })
                                    );
                                }
                            } catch (inventoryError) {
                                console.error('Error updating inventory:', inventoryError);
                                // Không throw error để không ảnh hưởng đến quá trình thanh toán
                            }
                        } else {
                            console.log(`⚠️ VNPay Return - Order ${orderId} already has status: ${currentOrder?.trang_thai}, skipping update`);
                        }
                    } catch (updateError) {
                        console.error('❌ Error updating order:', updateError);
                        console.error('Error stack:', updateError.stack);
                    }
                } else {
                    // Không có transaction hợp lệ hoặc amount không khớp - không cập nhật
                    if (!hasValidTransaction) {
                        console.log(`❌ VNPay Return - Order ${orderId} has responseCode='00' but no valid transaction number (${transactionNo}), NOT updating status`);
                    } else if (!amountMatches) {
                        console.log(`❌ VNPay Return - Order ${orderId} amount mismatch (received: ${amount}, expected: ${orderAmount}), NOT updating status`);
                    } else if (!donHang) {
                        console.log(`❌ VNPay Return - Order ${orderId} not found in database`);
                    }
                    // Vẫn redirect về frontend nhưng với status=failed vì không có transaction hợp lệ
                    const finalOrderIdForFailed = donHang ? donHang.don_hang_id : orderId;
                    return res.redirect(`${frontendUrl}/don-hang?status=failed&orderId=${finalOrderIdForFailed}&responseCode=${responseCode}&message=Invalid transaction&payment=vnpay`);
                }
                // Đảm bảo redirect với don_hang_id (số) thay vì orderId (có thể là ma_don_hang)
                const finalOrderId = donHang ? donHang.don_hang_id : orderId;
                return res.redirect(`${frontendUrl}/don-hang?status=success&orderId=${finalOrderId}&transactionNo=${transactionNo}&payment=vnpay`);
            } else if (responseCode === '24' || responseCode === '07') {
                // Người dùng hủy thanh toán hoặc giao dịch bị hủy
                // KHÔNG cập nhật trạng thái, để frontend có thể xóa đơn hàng
                console.log(`VNPay Return - Payment CANCELLED, keeping status as "Chờ thanh toán" for order: ${orderId} (responseCode: ${responseCode})`);
                const finalOrderIdForCancel = donHang ? donHang.don_hang_id : orderId;
                return res.redirect(`${frontendUrl}/don-hang?status=cancel&orderId=${finalOrderIdForCancel}&responseCode=${responseCode}&payment=vnpay`);
            } else {
                // Thanh toán thất bại với các mã lỗi khác
                // CHỈ cập nhật trạng thái nếu đơn hàng vẫn ở trạng thái "Chờ thanh toán"
                // và không phải là trường hợp người dùng bấm trở lại
                if (donHang && donHang.trang_thai === 'Chờ thanh toán') {
                    // Không cập nhật thành "Thanh toán thất bại" ngay, để người dùng có thể thử lại
                    // Chỉ log lại để theo dõi
                    console.log(`VNPay Return - Order ${orderId} payment failed (responseCode: ${responseCode}), but keeping status as "Chờ thanh toán"`);
                }
                const finalOrderIdForFailed2 = donHang ? donHang.don_hang_id : orderId;
                return res.redirect(`${frontendUrl}/don-hang?status=failed&orderId=${finalOrderIdForFailed2}&responseCode=${responseCode}&payment=vnpay`);
            }
        } else {
            // Chữ ký không hợp lệ
            const frontendUrl = vnpayConfig.vnp_FrontendUrl;
            return res.redirect(`${frontendUrl}/don-hang?status=error&message=Invalid signature`);
        }
    } catch (error) {
        console.error('Error processing VNPay return:', error);
        const frontendUrl = vnpayConfig.vnp_FrontendUrl;
        return res.redirect(`${frontendUrl}/don-hang?status=error&message=Server error`);
    }
};

// Xử lý IPN (Instant Payment Notification) từ VNPay
export const vnpayIPN = async (req, res) => {
    try {
        let vnp_Params = { ...req.query };
        const secureHash = vnp_Params['vnp_SecureHash'];
        const orderId = vnp_Params['vnp_TxnRef'];
        const rspCode = vnp_Params['vnp_ResponseCode'];

        delete vnp_Params['vnp_SecureHash'];
        delete vnp_Params['vnp_SecureHashType'];

        vnp_Params = sortObject(vnp_Params);
        const secretKey = vnpayConfig.vnp_HashSecret;
        const signData = qs.stringify(vnp_Params, { encode: false });
        const hmac = crypto.createHmac("sha512", secretKey);
        const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest("hex");

        let checkOrderId = false;
        let checkAmount = false;
        let paymentStatus = '0';
        let donHang = null;

        try {
            donHang = await prisma.donhang.findFirst({
                where: {
                    OR: [
                        { ma_don_hang: orderId },
                        { don_hang_id: parseInt(orderId) }
                    ]
                }
            });

            if (donHang) {
                checkOrderId = true;
                const vnpAmount = vnp_Params['vnp_Amount'] ? parseInt(vnp_Params['vnp_Amount']) / 100 : 0;
                const orderAmount = parseFloat(donHang.tong_tien);
                checkAmount = Math.abs(vnpAmount - orderAmount) < 0.01;

                if (donHang.trang_thai === 'Đã xác nhận' || donHang.trang_thai === 'Đang xử lý') {
                    paymentStatus = '1';
                } else if (donHang.trang_thai === 'Đã hủy') {
                    paymentStatus = '2';
                }
            }
        } catch (dbError) {
            console.error('Error checking order:', dbError);
        }

        if (secureHash === signed) {
            if (checkOrderId) {
                if (checkAmount) {
                    if (paymentStatus === '0') {
                        if (rspCode === '00') {
                            // Thanh toán thành công - CHỈ cập nhật nếu:
                            // 1. Có transaction number hợp lệ từ IPN
                            // 2. Amount đã được verify (checkAmount = true)
                            // 3. Đơn hàng vẫn ở trạng thái "Chờ thanh toán"
                            const transactionNo = vnp_Params['vnp_TransactionNo'];
                            const hasValidTransaction = transactionNo && transactionNo !== '0' && transactionNo.trim() !== '';

                            if (hasValidTransaction && checkAmount && donHang && donHang.trang_thai === 'Chờ thanh toán') {
                                try {
                                    // Double-check: Kiểm tra lại trạng thái trước khi cập nhật để tránh race condition
                                    const currentOrder = await prisma.donhang.findUnique({
                                        where: { don_hang_id: donHang.don_hang_id },
                                        select: { trang_thai: true }
                                    });

                                    // CHỈ cập nhật nếu vẫn còn ở trạng thái "Chờ thanh toán"
                                    if (currentOrder && currentOrder.trang_thai === 'Chờ thanh toán') {
                                        // Cập nhật trạng thái đơn hàng
                                        await prisma.donhang.update({
                                            where: { don_hang_id: donHang.don_hang_id },
                                            data: {
                                                trang_thai: 'Đã xác nhận',
                                                ngay_cap_nhat: new Date()
                                            }
                                        });
                                        console.log(`VNPay IPN - Order ${orderId} successfully updated to "Đã xác nhận" (Transaction: ${transactionNo}, Amount verified)`);

                                        // Trừ số lượng tồn kho của sách trong đơn hàng
                                        try {
                                            const orderWithDetails = await prisma.donhang.findUnique({
                                                where: { don_hang_id: donHang.don_hang_id },
                                                include: {
                                                    chitietdonhang: true
                                                }
                                            });

                                            if (orderWithDetails && orderWithDetails.chitietdonhang) {
                                                await Promise.all(
                                                    orderWithDetails.chitietdonhang.map(async (item) => {
                                                        const sach = await prisma.sach.findUnique({
                                                            where: { sach_id: item.sach_id },
                                                            select: { so_luong: true }
                                                        });

                                                        if (sach) {
                                                            const soLuongMoi = Math.max(0, sach.so_luong - item.so_luong);
                                                            await prisma.sach.update({
                                                                where: { sach_id: item.sach_id },
                                                                data: { so_luong: soLuongMoi }
                                                            });
                                                            console.log(`VNPay IPN - Đã trừ ${item.so_luong} sách ${item.sach_id} khỏi kho (số lượng còn lại: ${soLuongMoi})`);
                                                        }
                                                    })
                                                );
                                            }
                                        } catch (inventoryError) {
                                            console.error('Error updating inventory:', inventoryError);
                                            // Không throw error để không ảnh hưởng đến quá trình thanh toán
                                        }

                                        // Gửi email thông báo cập nhật trạng thái đơn hàng
                                        try {
                                            const orderForEmail = await prisma.donhang.findUnique({
                                                where: { don_hang_id: donHang.don_hang_id },
                                                include: {
                                                    khachhang: true,
                                                    phuongthucthanhtoan: true,
                                                    phuongthucvanchuyen: true,
                                                    voucher: true,
                                                    chitietdonhang: {
                                                        include: {
                                                            sach: true
                                                        }
                                                    },
                                                    danhgia: true
                                                }
                                            });

                                            if (orderForEmail && orderForEmail.email_nguoi_nhan) {
                                                console.log(`📧 Đang gửi email thông báo thanh toán thành công cho đơn hàng #${orderForEmail.ma_don_hang} đến ${orderForEmail.email_nguoi_nhan}`);
                                                const emailSent = await sendOrderStatusUpdateEmail(orderForEmail, 'Chờ thanh toán');
                                                if (emailSent) {
                                                    console.log(`✅ Email thông báo thanh toán thành công cho đơn hàng #${orderForEmail.ma_don_hang} đã được gửi`);
                                                } else {
                                                    console.warn(`⚠️ Email thông báo thanh toán thành công cho đơn hàng #${orderForEmail.ma_don_hang} không được gửi (service trả về false)`);
                                                }
                                            }
                                        } catch (emailError) {
                                            console.error(`❌ Lỗi gửi email thông báo thanh toán thành công cho đơn hàng ${orderId}:`, emailError.message || emailError);
                                            // Không throw error để không ảnh hưởng đến quá trình thanh toán
                                        }
                                    } else {
                                        console.log(`VNPay IPN - Order ${orderId} already has status: ${currentOrder?.trang_thai}, skipping update`);
                                    }
                                } catch (updateError) {
                                    console.error('Error updating order:', updateError);
                                }
                            } else {
                                if (!hasValidTransaction) {
                                    console.log(`VNPay IPN - Order ${orderId} has rspCode='00' but no valid transaction number (${transactionNo}), NOT updating status`);
                                } else if (!checkAmount) {
                                    console.log(`VNPay IPN - Order ${orderId} amount mismatch, NOT updating status`);
                                } else {
                                    console.log(`VNPay IPN - Order ${orderId} has status: ${donHang?.trang_thai}, not updating`);
                                }
                            }
                            return res.status(200).json({ RspCode: '00', Message: 'Success' });
                        } else {
                            // Thanh toán thất bại - KHÔNG cập nhật trạng thái để người dùng có thể thử lại
                            // Chỉ log để theo dõi
                            console.log(`VNPay IPN - Order ${orderId} payment failed (rspCode: ${rspCode}), keeping status as "Chờ thanh toán"`);
                            return res.status(200).json({ RspCode: '00', Message: 'Success' });
                        }
                    } else {
                        // Đơn hàng đã được cập nhật trạng thái trước đó
                        console.log(`VNPay IPN - Order ${orderId} already processed (paymentStatus: ${paymentStatus})`);
                        return res.status(200).json({ RspCode: '02', Message: 'This order has been updated to the payment status' });
                    }
                } else {
                    return res.status(200).json({ RspCode: '04', Message: 'Amount invalid' });
                }
            } else {
                return res.status(200).json({ RspCode: '01', Message: 'Order not found' });
            }
        } else {
            return res.status(200).json({ RspCode: '97', Message: 'Checksum failed' });
        }
    } catch (error) {
        console.error('Error processing VNPay IPN:', error);
        return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
    }
};

export const queryTransaction = async (req, res) => {
    try {
        process.env.TZ = 'Asia/Ho_Chi_Minh';
        const { orderId, transDate, orderInfo } = req.body;

        if (!orderId || !transDate) {
            return res.status(400).json({
                message: "Thiếu orderId hoặc transDate",
                success: false
            });
        }

        const date = new Date();
        const vnp_RequestId = formatTime(date);
        const vnp_CreateDate = formatDateTime(date);
        const vnp_Version = '2.1.0';
        const vnp_Command = 'querydr';
        const vnp_TmnCode = vnpayConfig.vnp_TmnCode;
        const vnp_IpAddr = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            (req.connection?.socket ? req.connection.socket.remoteAddress : null) ||
            '127.0.0.1';
        const vnp_OrderInfo = orderInfo || `Truy van GD ma:${orderId}`;

        const dataToSign = [
            vnp_RequestId,
            vnp_Version,
            vnp_Command,
            vnp_TmnCode,
            orderId,
            transDate,
            vnp_CreateDate,
            vnp_IpAddr,
            vnp_OrderInfo
        ].join('|');

        const hmac = crypto.createHmac("sha512", vnpayConfig.vnp_HashSecret);
        const vnp_SecureHash = hmac.update(Buffer.from(dataToSign, 'utf-8')).digest("hex");

        const payload = {
            vnp_RequestId,
            vnp_Version,
            vnp_Command,
            vnp_TmnCode,
            vnp_TxnRef: orderId,
            vnp_OrderInfo,
            vnp_TransactionDate: transDate,
            vnp_CreateDate,
            vnp_IpAddr,
            vnp_SecureHash
        };

        const { data } = await axios.post(vnpayConfig.vnp_Api, payload);

        return res.status(200).json({
            message: "Truy vấn giao dịch thành công",
            success: true,
            data
        });
    } catch (error) {
        console.error('Error querying VNPay transaction:', error);
        return res.status(500).json({
            message: "Lỗi server khi truy vấn giao dịch",
            success: false,
            error: error.message
        });
    }
};

export const refundTransaction = async (req, res) => {
    try {
        process.env.TZ = 'Asia/Ho_Chi_Minh';
        const {
            orderId,
            transDate,
            amount,
            transType,
            user,
            orderInfo
        } = req.body;

        if (!orderId || !transDate || !amount || !transType || !user) {
            return res.status(400).json({
                message: "Thiếu thông tin: orderId, transDate, amount, transType, user",
                success: false
            });
        }

        const date = new Date();
        const vnp_RequestId = formatTime(date);
        const vnp_CreateDate = formatDateTime(date);
        const vnp_Version = '2.1.0';
        const vnp_Command = 'refund';
        const vnp_TmnCode = vnpayConfig.vnp_TmnCode;
        const vnp_IpAddr = req.headers['x-forwarded-for'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            (req.connection?.socket ? req.connection.socket.remoteAddress : null) ||
            '127.0.0.1';
        const vnp_OrderInfo = orderInfo || `Hoan tien GD ma:${orderId}`;
        const vnp_Amount = Math.round(parseFloat(amount) * 100);
        const vnp_TransactionNo = '0';

        const dataToSign = [
            vnp_RequestId,
            vnp_Version,
            vnp_Command,
            vnp_TmnCode,
            transType,
            orderId,
            vnp_Amount,
            vnp_TransactionNo,
            transDate,
            user,
            vnp_CreateDate,
            vnp_IpAddr,
            vnp_OrderInfo
        ].join('|');

        const hmac = crypto.createHmac("sha512", vnpayConfig.vnp_HashSecret);
        const vnp_SecureHash = hmac.update(Buffer.from(dataToSign, 'utf-8')).digest("hex");

        const payload = {
            vnp_RequestId,
            vnp_Version,
            vnp_Command,
            vnp_TmnCode,
            vnp_TransactionType: transType,
            vnp_TxnRef: orderId,
            vnp_Amount,
            vnp_TransactionNo,
            vnp_CreateBy: user,
            vnp_OrderInfo,
            vnp_TransactionDate: transDate,
            vnp_CreateDate,
            vnp_IpAddr,
            vnp_SecureHash
        };

        const { data } = await axios.post(vnpayConfig.vnp_Api, payload);

        return res.status(200).json({
            message: "Hoàn tiền giao dịch thành công",
            success: true,
            data
        });
    } catch (error) {
        console.error('Error refunding VNPay transaction:', error);
        return res.status(500).json({
            message: "Lỗi server khi hoàn tiền giao dịch",
            success: false,
            error: error.message
        });
    }
};
