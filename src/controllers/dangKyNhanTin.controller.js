import prisma from "../config/db.js";
import crypto from "crypto";

/**
 * Đăng ký nhận tin khi có sách mới
 */
export const dangKyNhanTin = async (req, res) => {
    try {
        const { email } = req.body;

        // Kiểm tra email có được cung cấp không
        if (!email) {
            return res.status(400).json({
                message: "Email không được để trống",
                success: false,
                data: null
            });
        }

        // Trim và validate email
        const emailTrimmed = email.trim().toLowerCase();
        if (!emailTrimmed || emailTrimmed === '') {
            return res.status(400).json({
                message: "Email không được để trống",
                success: false,
                data: null
            });
        }

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailTrimmed)) {
            return res.status(400).json({
                message: "Email không hợp lệ",
                success: false,
                data: null
            });
        }

        // Kiểm tra email đã đăng ký chưa
        const existingSubscription = await prisma.dangky_nhan_tin.findUnique({
            where: { email: emailTrimmed }
        });

        if (existingSubscription) {
            // Nếu đã đăng ký nhưng bị vô hiệu hóa, kích hoạt lại
            if (!existingSubscription.trang_thai) {
                const updated = await prisma.dangky_nhan_tin.update({
                    where: { email: emailTrimmed },
                    data: {
                        trang_thai: true,
                        ngay_cap_nhat: new Date()
                    }
                });

                return res.status(200).json({
                    message: "Đã kích hoạt lại đăng ký nhận tin thành công",
                    success: true,
                    data: {
                        email: updated.email,
                        trang_thai: updated.trang_thai
                    }
                });
            }

            // Nếu đã đăng ký và đang hoạt động
            return res.status(200).json({
                message: "Email này đã được đăng ký nhận tin",
                success: true,
                data: {
                    email: existingSubscription.email,
                    trang_thai: existingSubscription.trang_thai
                }
            });
        }

        // Tạo token xác nhận
        const tokenXacNhan = crypto.randomBytes(32).toString('hex');

        // Tạo đăng ký mới
        const newSubscription = await prisma.dangky_nhan_tin.create({
            data: {
                email: emailTrimmed,
                trang_thai: true,
                token_xac_nhan: tokenXacNhan,
                ngay_dang_ky: new Date(),
                ngay_cap_nhat: new Date()
            }
        });

        return res.status(201).json({
            message: "Đăng ký nhận tin thành công",
            success: true,
            data: {
                email: newSubscription.email,
                trang_thai: newSubscription.trang_thai
            }
        });
    } catch (error) {
        console.error("Lỗi khi đăng ký nhận tin:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Hủy đăng ký nhận tin
 */
export const huyDangKyNhanTin = async (req, res) => {
    try {
        const { email, token } = req.body;

        // Kiểm tra email có được cung cấp không
        if (!email) {
            return res.status(400).json({
                message: "Email không được để trống",
                success: false,
                data: null
            });
        }

        // Trim email
        const emailTrimmed = email.trim().toLowerCase();

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailTrimmed)) {
            return res.status(400).json({
                message: "Email không hợp lệ",
                success: false,
                data: null
            });
        }

        // Tìm đăng ký
        const subscription = await prisma.dangky_nhan_tin.findUnique({
            where: { email: emailTrimmed }
        });

        if (!subscription) {
            return res.status(404).json({
                message: "Email này chưa đăng ký nhận tin",
                success: false,
                data: null
            });
        }

        // Nếu có token, kiểm tra token
        if (token && subscription.token_xac_nhan !== token) {
            return res.status(400).json({
                message: "Token xác nhận không hợp lệ",
                success: false,
                data: null
            });
        }

        // Vô hiệu hóa đăng ký
        const updated = await prisma.dangky_nhan_tin.update({
            where: { email: emailTrimmed },
            data: {
                trang_thai: false,
                ngay_cap_nhat: new Date()
            }
        });

        return res.status(200).json({
            message: "Hủy đăng ký nhận tin thành công",
            success: true,
            data: {
                email: updated.email,
                trang_thai: updated.trang_thai
            }
        });
    } catch (error) {
        console.error("Lỗi khi hủy đăng ký nhận tin:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Kiểm tra trạng thái đăng ký
 */
export const kiemTraDangKy = async (req, res) => {
    try {
        const { email } = req.query;

        if (!email) {
            return res.status(400).json({
                message: "Email không được để trống",
                success: false,
                data: null
            });
        }

        const emailTrimmed = email.trim().toLowerCase();

        const subscription = await prisma.dangky_nhan_tin.findUnique({
            where: { email: emailTrimmed }
        });

        if (!subscription) {
            return res.status(200).json({
                message: "Email chưa đăng ký",
                success: true,
                data: {
                    email: emailTrimmed,
                    da_dang_ky: false
                }
            });
        }

        return res.status(200).json({
            message: "Đã tìm thấy đăng ký",
            success: true,
            data: {
                email: subscription.email,
                da_dang_ky: true,
                trang_thai: subscription.trang_thai
            }
        });
    } catch (error) {
        console.error("Lỗi khi kiểm tra đăng ký:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Lấy danh sách tất cả email đăng ký (chỉ admin)
 */
export const getAllDangKy = async (req, res) => {
    try {
        const subscriptions = await prisma.dangky_nhan_tin.findMany({
            orderBy: {
                ngay_dang_ky: 'desc'
            },
            select: {
                dang_ky_id: true,
                email: true,
                trang_thai: true,
                ngay_dang_ky: true,
                ngay_cap_nhat: true
            }
        });

        // Thống kê
        const activeCount = subscriptions.filter(sub => sub.trang_thai === true).length;
        const inactiveCount = subscriptions.length - activeCount;

        return res.status(200).json({
            message: "Lấy danh sách đăng ký thành công",
            success: true,
            data: subscriptions,
            stats: {
                total: subscriptions.length,
                active: activeCount,
                inactive: inactiveCount
            }
        });
    } catch (error) {
        console.error("Lỗi khi lấy danh sách đăng ký:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Test gửi email thông báo sách mới (chỉ admin - dùng để test)
 */
export const testSendNewBookEmail = async (req, res) => {
    try {
        const { sach_id } = req.body;

        if (!sach_id) {
            return res.status(400).json({
                message: "Vui lòng cung cấp sach_id",
                success: false,
                data: null
            });
        }

        // Kiểm tra số lượng người đăng ký trước
        // Lấy tất cả subscribers với trang_thai = true, sau đó filter và đếm
        const allSubscribersRaw = await prisma.dangky_nhan_tin.findMany({
            where: {
                trang_thai: true
            },
            select: {
                email: true
            }
        });

        const subscriberCount = allSubscribersRaw.filter(
            sub => sub.email && typeof sub.email === 'string' && sub.email.trim() !== ''
        ).length;

        // Lấy thông tin sách
        const sach = await prisma.sach.findUnique({
            where: { sach_id: parseInt(sach_id) },
            include: {
                sach_tacgia: {
                    include: {
                        tacgia: true
                    }
                },
                anhsach: {
                    orderBy: {
                        thu_tu: 'asc'
                    }
                },
                sach_nhaxuatban: {
                    include: {
                        nhaxuatban: true
                    }
                }
            }
        });

        if (!sach) {
            return res.status(404).json({
                message: "Không tìm thấy sách",
                success: false,
                data: null
            });
        }

        // Import hàm gửi email
        const { sendNewBookNotificationToSubscribers } = await import("../services/email.service.js");

        // Gửi email test
        const emailSent = await sendNewBookNotificationToSubscribers(sach);

        return res.status(200).json({
            message: emailSent ? "Email test đã được gửi thành công" : "Email test không được gửi (xem log để biết lý do)",
            success: emailSent,
            data: {
                sach_id: sach.sach_id,
                ten_sach: sach.ten_sach,
                email_sent: emailSent,
                subscriber_count: subscriberCount
            }
        });
    } catch (error) {
        console.error("Lỗi khi test gửi email:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Test gửi email đơn giản đến một email cụ thể (không cần sách)
 */
export const testSendSimpleEmail = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Vui lòng cung cấp email để test",
                success: false
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Email không hợp lệ",
                success: false
            });
        }

        const nodemailer = await import('nodemailer');
        const transporter = nodemailer.default.createTransport({
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT) || 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
            debug: true,
            logger: true
        });

        // Test connection
        await transporter.verify();

        // Gửi email test
        const info = await transporter.sendMail({
            from: `"BookStore Test" <${process.env.EMAIL_USER}>`,
            to: email,
            subject: "📧 Test Email - BookStore Newsletter",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #667eea;">✅ Email Test Thành Công!</h2>
                    <p>Xin chào,</p>
                    <p>Đây là email test từ hệ thống BookStore.</p>
                    <p>Nếu bạn nhận được email này, có nghĩa là:</p>
                    <ul>
                        <li>✅ Email service đã được cấu hình đúng</li>
                        <li>✅ SMTP connection hoạt động bình thường</li>
                        <li>✅ Email có thể được gửi thành công</li>
                    </ul>
                    <p style="margin-top: 30px; color: #666; font-size: 12px;">
                        © ${new Date().getFullYear()} BookStore
                    </p>
                </div>
            `,
            text: `Email Test Thành Công!\n\nĐây là email test từ hệ thống BookStore.\n\nNếu bạn nhận được email này, có nghĩa là email service đã hoạt động bình thường.`
        });


        return res.status(200).json({
            message: "Email test đã được gửi thành công",
            success: true,
            data: {
                email: email,
                message_id: info.messageId,
                response: info.response
            }
        });
    } catch (error) {
        console.error("Lỗi khi test gửi email đơn giản:", error);

        return res.status(500).json({
            message: "Lỗi khi gửi email test",
            success: false,
            error: error.message,
            error_code: error.code,
            error_response: error.response
        });
    }
};

/**
 * Kiểm tra trạng thái email service và số lượng người đăng ký
 */
export const checkEmailServiceStatus = async (req, res) => {
    try {
        // Kiểm tra cấu hình email
        const emailConfig = {
            EMAIL_HOST: process.env.EMAIL_HOST || 'NOT SET',
            EMAIL_PORT: process.env.EMAIL_PORT || 'NOT SET',
            EMAIL_USER: process.env.EMAIL_USER || 'NOT SET',
            EMAIL_PASS: process.env.EMAIL_PASS ? '***SET***' : 'NOT SET',
            FRONTEND_URL: process.env.FRONTEND_URL || 'NOT SET'
        };

        const isEmailConfigured = !!(process.env.EMAIL_HOST && process.env.EMAIL_USER && process.env.EMAIL_PASS);

        // Đếm số người đăng ký
        // Lấy tất cả subscribers với trang_thai = true, sau đó filter email không null
        const allSubscribersRaw = await prisma.dangky_nhan_tin.findMany({
            where: {
                trang_thai: true
            },
            select: {
                email: true,
                dang_ky_id: true
            }
        });

        // Filter chỉ lấy những email không null và hợp lệ
        const allSubscribers = allSubscribersRaw.filter(
            sub => sub.email && typeof sub.email === 'string' && sub.email.trim() !== ''
        );

        const subscriberCount = allSubscribers.length;

        // Test SMTP connection nếu đã cấu hình
        let smtpTest = {
            tested: false,
            success: false,
            error: null
        };

        if (isEmailConfigured) {
            try {
                const nodemailer = await import('nodemailer');
                const testTransporter = nodemailer.default.createTransport({
                    host: process.env.EMAIL_HOST,
                    port: parseInt(process.env.EMAIL_PORT) || 587,
                    secure: false,
                    auth: {
                        user: process.env.EMAIL_USER,
                        pass: process.env.EMAIL_PASS,
                    }
                });

                await testTransporter.verify();
                smtpTest = {
                    tested: true,
                    success: true,
                    error: null
                };
            } catch (smtpError) {
                smtpTest = {
                    tested: true,
                    success: false,
                    error: smtpError.message || 'SMTP connection failed'
                };
            }
        }

        const issues = [];
        if (!isEmailConfigured) {
            issues.push('Email service chưa được cấu hình (thiếu EMAIL_HOST, EMAIL_USER, hoặc EMAIL_PASS)');
        }
        if (subscriberCount === 0) {
            issues.push('Không có người đăng ký nhận tin (trang_thai = true)');
        }
        if (isEmailConfigured && smtpTest.tested && !smtpTest.success) {
            issues.push(`SMTP connection failed: ${smtpTest.error}`);
        }

        return res.status(200).json({
            message: "Kiểm tra trạng thái email service thành công",
            success: true,
            data: {
                email_configured: isEmailConfigured,
                email_config: emailConfig,
                smtp_test: smtpTest,
                subscriber_count: subscriberCount,
                subscribers: allSubscribers.map(sub => ({
                    id: sub.dang_ky_id,
                    email: sub.email
                })),
                status: isEmailConfigured && subscriberCount > 0 && smtpTest.success ? 'READY' : 'NOT_READY',
                issues: issues,
                recommendations: [
                    !isEmailConfigured && 'Cấu hình EMAIL_HOST, EMAIL_USER, EMAIL_PASS trong file .env và restart server',
                    subscriberCount === 0 && 'Đảm bảo có ít nhất 1 người đăng ký nhận tin với trang_thai = true',
                    isEmailConfigured && smtpTest.tested && !smtpTest.success && 'Kiểm tra lại email và mật khẩu. Với Gmail, cần dùng App Password.',
                    isEmailConfigured && subscriberCount > 0 && smtpTest.success && 'Hệ thống đã sẵn sàng. Hãy thử tạo sách mới hoặc test gửi email.'
                ].filter(Boolean)
            }
        });
    } catch (error) {
        console.error("Lỗi khi kiểm tra trạng thái email service:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Endpoint debug công khai - kiểm tra nhanh (không cần auth)
 */
export const debugEmailSystemPublic = async (req, res) => {
    try {
        const debugInfo = {
            step1_email_config: {},
            step2_subscribers: {},
            step3_smtp_test: {},
            summary: {
                all_checks_passed: false,
                issues: [],
                recommendations: []
            }
        };

        // Bước 1: Kiểm tra cấu hình email
        const emailConfig = {
            EMAIL_HOST: process.env.EMAIL_HOST || null,
            EMAIL_PORT: process.env.EMAIL_PORT || null,
            EMAIL_USER: process.env.EMAIL_USER || null,
            EMAIL_PASS: process.env.EMAIL_PASS ? '***SET***' : null,
            FRONTEND_URL: process.env.FRONTEND_URL || null
        };

        const isEmailConfigured = !!(emailConfig.EMAIL_HOST && emailConfig.EMAIL_USER && emailConfig.EMAIL_PASS);
        debugInfo.step1_email_config = {
            configured: isEmailConfigured,
            config: {
                EMAIL_HOST: emailConfig.EMAIL_HOST ? '✅ Đã cấu hình' : '❌ Chưa cấu hình',
                EMAIL_PORT: emailConfig.EMAIL_PORT || '❌ Chưa cấu hình (mặc định: 587)',
                EMAIL_USER: emailConfig.EMAIL_USER ? '✅ Đã cấu hình' : '❌ Chưa cấu hình',
                EMAIL_PASS: emailConfig.EMAIL_PASS ? '✅ Đã cấu hình' : '❌ Chưa cấu hình',
                FRONTEND_URL: emailConfig.FRONTEND_URL || '❌ Chưa cấu hình'
            },
            issues: []
        };

        if (!emailConfig.EMAIL_HOST) debugInfo.step1_email_config.issues.push('EMAIL_HOST chưa được cấu hình');
        if (!emailConfig.EMAIL_USER) debugInfo.step1_email_config.issues.push('EMAIL_USER chưa được cấu hình');
        if (!emailConfig.EMAIL_PASS) debugInfo.step1_email_config.issues.push('EMAIL_PASS chưa được cấu hình');

        if (!isEmailConfigured) {
            debugInfo.summary.issues.push('Email service chưa được cấu hình đầy đủ');
            debugInfo.summary.recommendations.push('Cấu hình EMAIL_HOST, EMAIL_USER, EMAIL_PASS trong file .env và restart server');
        }

        // Bước 2: Kiểm tra subscribers (chỉ đếm, không hiển thị email)
        let subscriberCount = 0;
        let validEmailCount = 0;
        try {
            const subscribers = await prisma.dangky_nhan_tin.findMany({
                where: {
                    trang_thai: true
                },
                select: {
                    email: true
                }
            });

            // Filter email không null và hợp lệ
            const validEmails = subscribers
                .map(sub => sub.email)
                .filter(email => email && typeof email === 'string' && email.trim() !== '');

            subscriberCount = subscribers.length;
            validEmailCount = validEmails.length;
        } catch (dbError) {
            debugInfo.step2_subscribers = {
                error: dbError.message,
                count: 0
            };
            debugInfo.summary.issues.push(`Lỗi database: ${dbError.message}`);
        }

        debugInfo.step2_subscribers = {
            total_count: subscriberCount,
            valid_email_count: validEmailCount,
            issues: []
        };

        if (subscriberCount === 0) {
            debugInfo.step2_subscribers.issues.push('Không có người đăng ký nhận tin nào');
            debugInfo.summary.issues.push('Không có người đăng ký nhận tin (trang_thai = true)');
            debugInfo.summary.recommendations.push('Đảm bảo có ít nhất 1 người đăng ký nhận tin trên website');
        } else if (validEmailCount === 0) {
            debugInfo.step2_subscribers.issues.push('Tất cả email đều rỗng hoặc không hợp lệ');
            debugInfo.summary.issues.push('Tất cả email đăng ký đều rỗng hoặc không hợp lệ');
        }

        // Bước 3: Test SMTP connection
        debugInfo.step3_smtp_test = {
            tested: false,
            success: false,
            error: null
        };

        if (isEmailConfigured) {
            try {
                const nodemailer = await import('nodemailer');
                const testTransporter = nodemailer.default.createTransport({
                    host: emailConfig.EMAIL_HOST,
                    port: parseInt(emailConfig.EMAIL_PORT) || 587,
                    secure: false,
                    auth: {
                        user: emailConfig.EMAIL_USER,
                        pass: process.env.EMAIL_PASS,
                    }
                });

                await testTransporter.verify();
                debugInfo.step3_smtp_test = {
                    tested: true,
                    success: true,
                    error: null
                };
            } catch (smtpError) {
                debugInfo.step3_smtp_test = {
                    tested: true,
                    success: false,
                    error: smtpError.message,
                    error_code: smtpError.code
                };
                debugInfo.summary.issues.push(`SMTP connection failed: ${smtpError.message}`);
                debugInfo.summary.recommendations.push('Kiểm tra lại email và mật khẩu. Với Gmail, cần dùng App Password');
            }
        } else {
            debugInfo.step3_smtp_test.error = 'Email chưa được cấu hình, không thể test SMTP';
        }

        // Tổng kết
        debugInfo.summary.all_checks_passed = isEmailConfigured &&
            validEmailCount > 0 &&
            debugInfo.step3_smtp_test.success;

        if (debugInfo.summary.all_checks_passed) {
            debugInfo.summary.recommendations.push('✅ Tất cả điều kiện đã đáp ứng! Hệ thống sẵn sàng gửi email.');
            debugInfo.summary.recommendations.push('💡 Khi tạo sách mới, email sẽ tự động được gửi đến tất cả người đăng ký.');
        }

        return res.status(200).json({
            message: "Kiểm tra hệ thống email thành công",
            success: true,
            data: debugInfo
        });
    } catch (error) {
        console.error("Lỗi khi debug email system:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

/**
 * Endpoint debug toàn diện - kiểm tra tất cả các điều kiện (cần auth admin)
 */
export const debugEmailSystem = async (req, res) => {
    try {
        const debugInfo = {
            step1_email_config: {},
            step2_subscribers: {},
            step3_smtp_test: {},
            step4_sample_book: {},
            step5_test_send: {},
            summary: {
                all_checks_passed: false,
                issues: [],
                recommendations: []
            }
        };

        // Bước 1: Kiểm tra cấu hình email
        const emailConfig = {
            EMAIL_HOST: process.env.EMAIL_HOST || null,
            EMAIL_PORT: process.env.EMAIL_PORT || null,
            EMAIL_USER: process.env.EMAIL_USER || null,
            EMAIL_PASS: process.env.EMAIL_PASS ? '***SET***' : null,
            FRONTEND_URL: process.env.FRONTEND_URL || null
        };

        const isEmailConfigured = !!(emailConfig.EMAIL_HOST && emailConfig.EMAIL_USER && emailConfig.EMAIL_PASS);
        debugInfo.step1_email_config = {
            configured: isEmailConfigured,
            config: emailConfig,
            issues: []
        };

        if (!emailConfig.EMAIL_HOST) debugInfo.step1_email_config.issues.push('EMAIL_HOST chưa được cấu hình');
        if (!emailConfig.EMAIL_USER) debugInfo.step1_email_config.issues.push('EMAIL_USER chưa được cấu hình');
        if (!emailConfig.EMAIL_PASS) debugInfo.step1_email_config.issues.push('EMAIL_PASS chưa được cấu hình');

        if (!isEmailConfigured) {
            debugInfo.summary.issues.push('Email service chưa được cấu hình đầy đủ');
            debugInfo.summary.recommendations.push('Cấu hình EMAIL_HOST, EMAIL_USER, EMAIL_PASS trong file .env và restart server');
        }

        // Bước 2: Kiểm tra subscribers
        let subscribers = [];
        try {
            const subscribersRaw = await prisma.dangky_nhan_tin.findMany({
                where: {
                    trang_thai: true
                },
                select: {
                    email: true,
                    dang_ky_id: true,
                    trang_thai: true
                }
            });

            // Filter chỉ lấy những email không null và hợp lệ
            subscribers = subscribersRaw.filter(
                sub => sub.email && typeof sub.email === 'string' && sub.email.trim() !== ''
            );
        } catch (dbError) {
            console.error('Lỗi database:', dbError);
            debugInfo.step2_subscribers = {
                error: dbError.message,
                count: 0
            };
            debugInfo.summary.issues.push(`Lỗi database: ${dbError.message}`);
        }

        const validEmails = subscribers
            .map(sub => sub.email)
            .filter(email => email && typeof email === 'string' && email.trim() !== '');

        debugInfo.step2_subscribers = {
            total_count: subscribers.length,
            valid_email_count: validEmails.length,
            emails: validEmails,
            issues: []
        };

        if (subscribers.length === 0) {
            debugInfo.step2_subscribers.issues.push('Không có người đăng ký nhận tin nào');
            debugInfo.summary.issues.push('Không có người đăng ký nhận tin (trang_thai = true)');
            debugInfo.summary.recommendations.push('Đảm bảo có ít nhất 1 người đăng ký nhận tin trên website');
        } else if (validEmails.length === 0) {
            debugInfo.step2_subscribers.issues.push('Tất cả email đều rỗng hoặc không hợp lệ');
            debugInfo.summary.issues.push('Tất cả email đăng ký đều rỗng hoặc không hợp lệ');
        }

        // Bước 3: Test SMTP connection
        debugInfo.step3_smtp_test = {
            tested: false,
            success: false,
            error: null
        };

        if (isEmailConfigured) {
            try {
                const nodemailer = await import('nodemailer');
                const testTransporter = nodemailer.default.createTransport({
                    host: emailConfig.EMAIL_HOST,
                    port: parseInt(emailConfig.EMAIL_PORT) || 587,
                    secure: false,
                    auth: {
                        user: emailConfig.EMAIL_USER,
                        pass: process.env.EMAIL_PASS,
                    }
                });

                await testTransporter.verify();
                debugInfo.step3_smtp_test = {
                    tested: true,
                    success: true,
                    error: null
                };
            } catch (smtpError) {
                console.error('SMTP connection failed:', smtpError.message);
                debugInfo.step3_smtp_test = {
                    tested: true,
                    success: false,
                    error: smtpError.message,
                    error_code: smtpError.code
                };
                debugInfo.summary.issues.push(`SMTP connection failed: ${smtpError.message}`);
                debugInfo.summary.recommendations.push('Kiểm tra lại email và mật khẩu. Với Gmail, cần dùng App Password');
            }
        } else {
            debugInfo.step3_smtp_test.error = 'Email chưa được cấu hình, không thể test SMTP';
        }

        // Bước 4: Lấy sách mẫu để test
        try {
            const sampleBook = await prisma.sach.findFirst({
                orderBy: {
                    sach_id: 'desc'
                },
                include: {
                    sach_tacgia: {
                        include: {
                            tacgia: true
                        }
                    },
                    anhsach: {
                        orderBy: {
                            thu_tu: 'asc'
                        },
                        take: 1
                    }
                }
            });

            if (sampleBook) {
                debugInfo.step4_sample_book = {
                    found: true,
                    sach_id: sampleBook.sach_id,
                    ten_sach: sampleBook.ten_sach,
                    has_tacgia: !!(sampleBook.sach_tacgia && sampleBook.sach_tacgia.length > 0),
                    has_image: !!(sampleBook.anhsach && sampleBook.anhsach.length > 0)
                };
            } else {
                debugInfo.step4_sample_book = {
                    found: false,
                    message: 'Không tìm thấy sách nào trong database'
                };
                debugInfo.summary.issues.push('Không có sách nào trong database để test');
            }
        } catch (bookError) {
            console.error('Lỗi khi lấy sách mẫu:', bookError);
            debugInfo.step4_sample_book = {
                error: bookError.message
            };
        }

        // Bước 5: Test gửi email (nếu tất cả điều kiện đều OK)
        const canTestSend = isEmailConfigured &&
            validEmails.length > 0 &&
            debugInfo.step3_smtp_test.success &&
            debugInfo.step4_sample_book.found;

        if (canTestSend && req.query.test_send === 'true') {
            try {
                // Lấy đầy đủ thông tin sách từ database
                const fullBookData = await prisma.sach.findUnique({
                    where: { sach_id: debugInfo.step4_sample_book.sach_id },
                    include: {
                        sach_tacgia: {
                            include: {
                                tacgia: true
                            }
                        },
                        anhsach: {
                            orderBy: {
                                thu_tu: 'asc'
                            }
                        }
                    }
                });

                if (fullBookData) {
                    const { sendNewBookNotificationToSubscribers } = await import('../services/email.service.js');
                    const emailSent = await sendNewBookNotificationToSubscribers(fullBookData);
                    debugInfo.step5_test_send = {
                        tested: true,
                        success: emailSent,
                        message: emailSent ? 'Email đã được gửi thành công' : 'Email không được gửi (xem log để biết lý do)'
                    };
                } else {
                    debugInfo.step5_test_send = {
                        tested: true,
                        success: false,
                        error: 'Không tìm thấy sách trong database'
                    };
                }
            } catch (sendError) {
                debugInfo.step5_test_send = {
                    tested: true,
                    success: false,
                    error: sendError.message
                };
            }
        } else {
            debugInfo.step5_test_send = {
                tested: false,
                message: canTestSend
                    ? 'Thêm ?test_send=true vào URL để test gửi email'
                    : 'Không thể test gửi email vì một số điều kiện chưa đáp ứng'
            };
        }

        // Tổng kết
        debugInfo.summary.all_checks_passed = isEmailConfigured &&
            validEmails.length > 0 &&
            debugInfo.step3_smtp_test.success;

        if (debugInfo.summary.all_checks_passed) {
            debugInfo.summary.recommendations.push('✅ Tất cả điều kiện đã đáp ứng! Hệ thống sẵn sàng gửi email.');
            debugInfo.summary.recommendations.push('💡 Khi tạo sách mới, email sẽ tự động được gửi đến tất cả người đăng ký.');
        }

        return res.status(200).json({
            message: "Debug email system thành công",
            success: true,
            data: debugInfo
        });
    } catch (error) {
        console.error("Lỗi khi debug email system:", error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};
