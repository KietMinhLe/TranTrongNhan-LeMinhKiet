import nodemailer from 'nodemailer';
import prisma from '../config/db.js';

// Cấu hình email transporter
// Lưu ý: Cần cấu hình các biến môi trường sau trong file .env:
// EMAIL_HOST=smtp.gmail.com (hoặc SMTP server khác)
// EMAIL_PORT=587
// EMAIL_USER=your-email@gmail.com
// EMAIL_PASS=your-app-password (với Gmail cần dùng App Password)
// FRONTEND_URL=https://dh52111411.id.vn (URL frontend để tạo link reset)

const createTransporter = () => {
  // Log cấu hình hiện tại để debug
  console.log('\n📧 ===== EMAIL CONFIGURATION CHECK =====');
  console.log('EMAIL_HOST:', process.env.EMAIL_HOST || 'NOT SET');
  console.log('EMAIL_PORT:', process.env.EMAIL_PORT || 'NOT SET (default: 587)');
  console.log('EMAIL_USER:', process.env.EMAIL_USER || 'NOT SET');
  console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '***SET***' : 'NOT SET');
  console.log('FRONTEND_URL:', process.env.FRONTEND_URL || 'NOT SET (default: https://dh52111411.id.vn)');
  console.log('==========================================\n');

  // Nếu không có cấu hình email, trả về null (sẽ log thay vì gửi email)
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('⚠️ Email configuration not found. Email sending will be disabled.');
    console.warn('Please configure EMAIL_HOST, EMAIL_USER, EMAIL_PASS in .env file');
    console.warn('Make sure to restart the server after creating/updating .env file');
    return null;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    // Thêm debug để xem chi tiết
    debug: true,
    logger: true
  });

  // Test connection
  transporter.verify(function (error, success) {
    if (error) {
      console.error('❌ SMTP Connection Error:', error);
      console.error('Error Code:', error.code);
      console.error('Error Command:', error.command);
      console.error('Error Response:', error.response);
    } else {
      console.log('✅ SMTP Server is ready to send emails');
    }
  });

  return transporter;
};

/**
 * Gửi email reset password
 * @param {string} to - Email người nhận
 * @param {string} resetToken - Token để reset password
 * @param {string} userName - Tên người dùng (tùy chọn)
 * @returns {Promise<boolean>} - true nếu gửi thành công
 */
export const sendPasswordResetEmail = async (to, resetToken, userName = '') => {
  try {
    const transporter = createTransporter();
    // Tự động detect môi trường và chọn URL phù hợp
    const getFrontendUrl = () => {
      if (process.env.FRONTEND_URL) {
        return process.env.FRONTEND_URL;
      }
      // Nếu là development (NODE_ENV !== 'production'), dùng localhost
      if (process.env.NODE_ENV !== 'production') {
        return 'http://localhost:5173';
      }
      // Mặc định dùng production URL
      return 'https://dh52111411.id.vn';
    };
    const frontendUrl = getFrontendUrl();
    // Encode URL đúng cách để đảm bảo link hoạt động
    const resetLink = `${frontendUrl}/dat-lai-mat-khau?token=${encodeURIComponent(resetToken)}`;

    const mailOptions = {
      from: `"BookStore" <${process.env.EMAIL_USER}>`,
      to: to,
      subject: 'Đặt lại mật khẩu - BookStore',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Đặt lại mật khẩu</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">Đặt lại mật khẩu</h2>
            ${userName ? `<p>Xin chào <strong>${userName}</strong>,</p>` : '<p>Xin chào,</p>'}
            <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.</p>
            <p>Vui lòng click vào nút bên dưới để đặt lại mật khẩu:</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" 
                 target="_blank"
                 style="display: inline-block; background-color: #667eea; 
                        color: white !important; padding: 15px 30px; text-decoration: none !important; 
                        border-radius: 5px; font-weight: bold; font-size: 16px;
                        box-shadow: 0 2px 4px rgba(0,0,0,0.2);">
                Đặt lại mật khẩu
              </a>
            </div>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">Hoặc copy và paste link sau vào trình duyệt:</p>
            <div style="background: #fff; padding: 15px; border-radius: 5px; border: 1px solid #ddd; margin: 15px 0;">
              <a href="${resetLink}" 
                 target="_blank"
                 style="color: #667eea; text-decoration: underline; word-break: break-all; font-size: 12px; display: block;">
                ${resetLink}
              </a>
            </div>
            <p style="color: #999; font-size: 12px; margin-top: 30px;">
              <strong>Lưu ý:</strong> Link này sẽ hết hạn sau 1 giờ. Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
            </p>
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Tất cả quyền được bảo lưu.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
        Đặt lại mật khẩu - BookStore
        
        Xin chào${userName ? ` ${userName}` : ''},
        
        Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.
        
        Vui lòng truy cập link sau để đặt lại mật khẩu:
        ${resetLink}
        
        Link này sẽ hết hạn sau 1 giờ.
        
        Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua email này.
        
        © ${new Date().getFullYear()} BookStore
      `,
    };

    if (!transporter) {
      // Nếu không có cấu hình email, log thông tin để developer có thể test
      console.log('\n📧 ===== EMAIL RESET PASSWORD (DEV MODE) =====');
      console.log('To:', to);
      console.log('Reset Link:', resetLink);
      console.log('Token:', resetToken);
      console.log('==========================================\n');
      return true; // Trả về true để không block flow
    }

    console.log('\n📧 ===== SENDING EMAIL =====');
    console.log('From:', mailOptions.from);
    console.log('To:', mailOptions.to);
    console.log('Subject:', mailOptions.subject);
    console.log('Reset Link:', resetLink);
    console.log('============================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Password reset email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response);
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING EMAIL =====');
    console.error('Error Code:', error.code);
    console.error('Error Command:', error.command);
    console.error('Error Response:', error.response);
    console.error('Full Error:', error);
    console.error('===================================\n');
    throw error;
  }
};

/**
 * Gửi email thông báo đơn hàng mới cho khách hàng
 * @param {Object} donHang - Thông tin đơn hàng đầy đủ
 * @returns {Promise<boolean>} - true nếu gửi thành công
 */
export const sendOrderConfirmationEmail = async (donHang) => {
  try {
    // Kiểm tra email người nhận
    if (!donHang || !donHang.email_nguoi_nhan) {
      console.error('❌ Không thể gửi email: Thiếu email người nhận');
      return false;
    }

    // Trim và validate email
    const recipientEmail = donHang.email_nguoi_nhan.trim();
    if (!recipientEmail || recipientEmail === '') {
      console.error('❌ Không thể gửi email: Email người nhận rỗng');
      return false;
    }

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      console.error(`❌ Không thể gửi email: Email không hợp lệ - ${recipientEmail}`);
      return false;
    }

    const transporter = createTransporter();
    const frontendUrl = process.env.FRONTEND_URL || 'https://dh52111411.id.vn';

    // Format số tiền (xử lý Decimal từ Prisma và các giá trị null/undefined)
    const formatCurrency = (amount) => {
      // Xử lý giá trị null/undefined
      if (amount === null || amount === undefined) {
        return new Intl.NumberFormat('vi-VN', {
          style: 'currency',
          currency: 'VND'
        }).format(0);
      }

      // Xử lý Decimal từ Prisma (có thể là object với method toString() hoặc toNumber())
      let numericAmount = amount;
      if (typeof amount === 'object' && amount !== null) {
        // Nếu là Decimal object từ Prisma
        if (typeof amount.toNumber === 'function') {
          numericAmount = amount.toNumber();
        } else if (typeof amount.toString === 'function') {
          numericAmount = parseFloat(amount.toString()) || 0;
        } else {
          numericAmount = parseFloat(amount) || 0;
        }
      } else {
        // Chuyển đổi sang số nếu là string
        numericAmount = parseFloat(amount) || 0;
      }

      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(numericAmount);
    };

    // Format ngày tháng
    const formatDate = (date) => {
      return new Date(date).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    // Tạo danh sách sách trong email
    const itemsList = donHang.chitietdonhang?.map(item => `
            <tr>
                <td style="padding: 10px; border-bottom: 1px solid #e0e0e0;">
                    ${item.sach?.ten_sach || 'N/A'}
                </td>
                <td style="padding: 10px; text-align: center; border-bottom: 1px solid #e0e0e0;">
                    ${item.so_luong}
                </td>
                <td style="padding: 10px; text-align: right; border-bottom: 1px solid #e0e0e0;">
                    ${formatCurrency(item.gia_luc_mua)}
                </td>
                <td style="padding: 10px; text-align: right; border-bottom: 1px solid #e0e0e0; font-weight: bold;">
                    ${formatCurrency(item.gia_luc_mua * item.so_luong)}
                </td>
            </tr>
        `).join('') || '';

    const mailOptions = {
      from: `"BookStore" <${process.env.EMAIL_USER}>`,
      to: recipientEmail, // Sử dụng email đã được validate và trim
      subject: `Xác nhận đơn hàng #${donHang.ma_don_hang} - BookStore`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Xác nhận đơn hàng</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 700px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">Cảm ơn bạn đã đặt hàng!</h2>
            <p>Xin chào <strong>${donHang.ten_nguoi_nhan}</strong>,</p>
            <p>Chúng tôi đã nhận được đơn hàng của bạn. Dưới đây là thông tin chi tiết:</p>
            
            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea;">
              <h3 style="margin-top: 0; color: #667eea;">Thông tin đơn hàng</h3>
              <p><strong>Mã đơn hàng:</strong> ${donHang.ma_don_hang}</p>
              <p><strong>Ngày đặt hàng:</strong> ${formatDate(donHang.ngay_dat_hang)}</p>
              <p><strong>Trạng thái:</strong> <span style="color: #667eea; font-weight: bold;">${donHang.trang_thai}</span></p>
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Thông tin giao hàng</h3>
              <p><strong>Người nhận:</strong> ${donHang.ten_nguoi_nhan}</p>
              <p><strong>Số điện thoại:</strong> ${donHang.sdt_nguoi_nhan}</p>
              <p><strong>Địa chỉ:</strong> ${donHang.dia_chi_giao_hang}</p>
              <p><strong>Phương thức vận chuyển:</strong> ${donHang.phuongthucvanchuyen?.ten_phuong_thuc || 'N/A'}</p>
              <p><strong>Phương thức thanh toán:</strong> ${donHang.phuongthucthanhtoan?.ten_phuong_thuc || 'N/A'}</p>
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Chi tiết đơn hàng</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="background: #f5f5f5;">
                    <th style="padding: 10px; text-align: left; border-bottom: 2px solid #667eea;">Sản phẩm</th>
                    <th style="padding: 10px; text-align: center; border-bottom: 2px solid #667eea;">Số lượng</th>
                    <th style="padding: 10px; text-align: right; border-bottom: 2px solid #667eea;">Đơn giá</th>
                    <th style="padding: 10px; text-align: right; border-bottom: 2px solid #667eea;">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsList}
                </tbody>
              </table>
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="margin-top: 0; color: #333;">Tổng thanh toán</h3>
              <table style="width: 100%;">
                <tr>
                  <td style="padding: 5px 0;">Tạm tính:</td>
                  <td style="padding: 5px 0; text-align: right;">${formatCurrency(donHang.tam_tinh)}</td>
                </tr>
                <tr>
                  <td style="padding: 5px 0;">Phí vận chuyển:</td>
                  <td style="padding: 5px 0; text-align: right;">${formatCurrency(donHang.phi_van_chuyen || 0)}</td>
                </tr>
                ${(donHang.giam_gia_voucher && donHang.giam_gia_voucher > 0) ? `
                <tr>
                  <td style="padding: 5px 0; color: #28a745;">Giảm giá (Voucher):</td>
                  <td style="padding: 5px 0; text-align: right; color: #28a745;">-${formatCurrency(donHang.giam_gia_voucher)}</td>
                </tr>
                ` : ''}
                ${(donHang.giam_gia_chuyen_khoan && donHang.giam_gia_chuyen_khoan > 0) ? `
                <tr>
                  <td style="padding: 5px 0; color: #28a745;">Giảm giá (Chuyển khoản):</td>
                  <td style="padding: 5px 0; text-align: right; color: #28a745;">-${formatCurrency(parseFloat(donHang.giam_gia_chuyen_khoan))}</td>
                </tr>
                ` : ''}
                <tr style="border-top: 2px solid #667eea; font-size: 18px; font-weight: bold;">
                  <td style="padding: 10px 0;">Tổng cộng:</td>
                  <td style="padding: 10px 0; text-align: right; color: #667eea;">${formatCurrency(donHang.tong_tien || 0)}</td>
                </tr>
              </table>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/don-hang/${donHang.don_hang_id}" 
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; padding: 15px 30px; text-decoration: none; 
                        border-radius: 5px; font-weight: bold;">
                Xem chi tiết đơn hàng
              </a>
            </div>

            <p style="color: #666; font-size: 14px;">
              Chúng tôi sẽ gửi email cập nhật khi đơn hàng của bạn thay đổi trạng thái.
            </p>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              Nếu có thắc mắc, vui lòng liên hệ với chúng tôi qua email hoặc số điện thoại hỗ trợ.<br>
              © ${new Date().getFullYear()} BookStore. Tất cả quyền được bảo lưu.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
        Xác nhận đơn hàng #${donHang.ma_don_hang} - BookStore
        
        Xin chào ${donHang.ten_nguoi_nhan},
        
        Chúng tôi đã nhận được đơn hàng của bạn.
        
        Thông tin đơn hàng:
        - Mã đơn hàng: ${donHang.ma_don_hang}
        - Ngày đặt hàng: ${formatDate(donHang.ngay_dat_hang)}
        - Trạng thái: ${donHang.trang_thai}
        
        Thông tin giao hàng:
        - Người nhận: ${donHang.ten_nguoi_nhan}
        - Số điện thoại: ${donHang.sdt_nguoi_nhan}
        - Địa chỉ: ${donHang.dia_chi_giao_hang}
        
        Tổng thanh toán: ${formatCurrency(donHang.tong_tien)}
        
        Xem chi tiết đơn hàng: ${frontendUrl}/don-hang/${donHang.don_hang_id}
        
        © ${new Date().getFullYear()} BookStore
      `,
    };

    if (!transporter) {
      console.log('\n📧 ===== EMAIL ORDER CONFIRMATION (DEV MODE) =====');
      console.log('To:', recipientEmail);
      console.log('Order Code:', donHang.ma_don_hang);
      console.log('Total:', formatCurrency(donHang.tong_tien));
      console.log('Status: Email service not configured - email not sent');
      console.log('==========================================\n');
      return false; // Trả về false thay vì true khi không có transporter
    }

    console.log('\n📧 ===== SENDING ORDER CONFIRMATION EMAIL =====');
    console.log('From:', mailOptions.from);
    console.log('To:', mailOptions.to);
    console.log('Order Code:', donHang.ma_don_hang);
    console.log('Subject:', mailOptions.subject);
    console.log('============================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Order confirmation email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response || 'No response');
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING ORDER EMAIL =====');
    console.error('Error Code:', error.code);
    console.error('Error Command:', error.command);
    console.error('Error Response:', error.response);
    console.error('Error Message:', error.message);
    console.error('Full Error:', error);
    console.error('===================================\n');
    // Không throw error để không ảnh hưởng đến việc tạo đơn hàng
    return false;
  }
};

/**
 * Gửi email thông báo cập nhật trạng thái đơn hàng
 * @param {Object} donHang - Thông tin đơn hàng đầy đủ
 * @param {string} oldStatus - Trạng thái cũ (tùy chọn)
 * @returns {Promise<boolean>} - true nếu gửi thành công
 */
export const sendOrderStatusUpdateEmail = async (donHang, oldStatus = null) => {
  try {
    // Kiểm tra email người nhận
    if (!donHang || !donHang.email_nguoi_nhan) {
      console.error('❌ Không thể gửi email: Thiếu email người nhận');
      return false;
    }

    // Trim và validate email
    const recipientEmail = donHang.email_nguoi_nhan.trim();
    if (!recipientEmail || recipientEmail === '') {
      console.error('❌ Không thể gửi email: Email người nhận rỗng');
      return false;
    }

    // Kiểm tra định dạng email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      console.error(`❌ Không thể gửi email: Email không hợp lệ - ${recipientEmail}`);
      return false;
    }

    const transporter = createTransporter();
    const frontendUrl = process.env.FRONTEND_URL || 'https://dh52111411.id.vn';

    // Map trạng thái sang thông điệp
    const statusMessages = {
      'Chờ xác nhận': 'Đơn hàng của bạn đang chờ xác nhận',
      'Chờ thanh toán': 'Vui lòng thanh toán đơn hàng',
      'Đã xác nhận': 'Đơn hàng của bạn đã được xác nhận',
      'Đang vận chuyển': 'Đơn hàng của bạn đang được vận chuyển',
      'Đang giao hàng': 'Đơn hàng của bạn đang được giao',
      'Đã giao hàng': 'Đơn hàng của bạn đã được giao thành công',
      'Đã hủy': 'Đơn hàng của bạn đã bị hủy'
    };

    const statusMessage = statusMessages[donHang.trang_thai] || 'Trạng thái đơn hàng đã được cập nhật';

    const mailOptions = {
      from: `"BookStore" <${process.env.EMAIL_USER}>`,
      to: recipientEmail, // Sử dụng email đã được validate và trim
      subject: `Cập nhật đơn hàng #${donHang.ma_don_hang} - ${donHang.trang_thai}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Cập nhật đơn hàng</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">${statusMessage}</h2>
            <p>Xin chào <strong>${donHang.ten_nguoi_nhan}</strong>,</p>
            
            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea;">
              <p><strong>Mã đơn hàng:</strong> ${donHang.ma_don_hang}</p>
              ${oldStatus ? `<p><strong>Trạng thái cũ:</strong> ${oldStatus}</p>` : ''}
              <p><strong>Trạng thái mới:</strong> <span style="color: #667eea; font-weight: bold; font-size: 18px;">${donHang.trang_thai}</span></p>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/don-hang/${donHang.don_hang_id}" 
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; padding: 15px 30px; text-decoration: none; 
                        border-radius: 5px; font-weight: bold;">
                Xem chi tiết đơn hàng
              </a>
            </div>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Tất cả quyền được bảo lưu.
            </p>
          </div>
        </body>
        </html>
      `,
    };

    if (!transporter) {
      console.log('\n📧 ===== EMAIL ORDER STATUS UPDATE (DEV MODE) =====');
      console.log('To:', recipientEmail);
      console.log('Order Code:', donHang.ma_don_hang);
      console.log('Status:', donHang.trang_thai);
      console.log('Old Status:', oldStatus || 'N/A');
      console.log('Status: Email service not configured - email not sent');
      console.log('==========================================\n');
      return false; // Trả về false thay vì true khi không có transporter
    }

    console.log('\n📧 ===== SENDING ORDER STATUS UPDATE EMAIL =====');
    console.log('From:', mailOptions.from);
    console.log('To:', mailOptions.to);
    console.log('Order Code:', donHang.ma_don_hang);
    console.log('Subject:', mailOptions.subject);
    console.log('Old Status:', oldStatus || 'N/A');
    console.log('New Status:', donHang.trang_thai);
    console.log('============================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Order status update email sent successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response || 'No response');
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING ORDER STATUS EMAIL =====');
    console.error('Error Code:', error.code);
    console.error('Error Command:', error.command);
    console.error('Error Response:', error.response);
    console.error('Error Message:', error.message);
    console.error('Full Error:', error);
    console.error('===================================\n');
    return false;
  }
};

/**
 * Lấy danh sách email admin từ database
 * @returns {Promise<string[]>} - Mảng các email admin
 */
const getAdminEmails = async () => {
  try {
    const admins = await prisma.quantrivien.findMany({
      where: {
        trang_thai: true, // Chỉ lấy admin đang hoạt động
        email: { not: null }
      },
      select: {
        email: true
      }
    });

    return admins.map(admin => admin.email).filter(email => email);
  } catch (error) {
    console.error('Lỗi khi lấy danh sách admin emails:', error);
    return [];
  }
};

/**
 * Gửi email thông báo đơn hàng mới cho admin
 * @param {Object} donHang - Thông tin đơn hàng đầy đủ
 * @returns {Promise<boolean>} - true nếu gửi thành công
 */
export const sendNewOrderNotificationToAdmin = async (donHang) => {
  try {
    if (!donHang) {
      console.error('❌ Không thể gửi email: Thiếu thông tin đơn hàng');
      return false;
    }

    const transporter = createTransporter();
    const frontendUrl = process.env.FRONTEND_URL || 'https://dh52111411.id.vn';

    // Lấy danh sách email admin
    const adminEmails = await getAdminEmails();

    if (adminEmails.length === 0) {
      console.warn('⚠️ Không tìm thấy email admin nào để gửi thông báo đơn hàng mới.');
      return false;
    }

    // Format số tiền (xử lý Decimal từ Prisma và các giá trị null/undefined)
    const formatCurrency = (amount) => {
      if (amount === null || amount === undefined) {
        return new Intl.NumberFormat('vi-VN', {
          style: 'currency',
          currency: 'VND'
        }).format(0);
      }

      let numericAmount = amount;
      if (typeof amount === 'object' && amount !== null) {
        if (typeof amount.toNumber === 'function') {
          numericAmount = amount.toNumber();
        } else if (typeof amount.toString === 'function') {
          numericAmount = parseFloat(amount.toString()) || 0;
        } else {
          numericAmount = parseFloat(amount) || 0;
        }
      } else {
        numericAmount = parseFloat(amount) || 0;
      }

      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(numericAmount);
    };

    // Format ngày tháng
    const formatDate = (date) => {
      return new Date(date).toLocaleString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    // Tạo danh sách sách trong email
    const itemsList = donHang.chitietdonhang?.map(item => `
            <tr>
                <td style="padding: 10px; border-bottom: 1px solid #e0e0e0;">
                    ${item.sach?.ten_sach || 'N/A'}
                </td>
                <td style="padding: 10px; text-align: center; border-bottom: 1px solid #e0e0e0;">
                    ${item.so_luong}
                </td>
                <td style="padding: 10px; text-align: right; border-bottom: 1px solid #e0e0e0;">
                    ${formatCurrency(item.gia_luc_mua)}
                </td>
                <td style="padding: 10px; text-align: right; border-bottom: 1px solid #e0e0e0; font-weight: bold;">
                    ${formatCurrency(item.gia_luc_mua * item.so_luong)}
                </td>
            </tr>
        `).join('') || '';

    const mailOptions = {
      from: `"BookStore - Hệ thống quản lý" <${process.env.EMAIL_USER}>`,
      to: adminEmails.join(', '),
      subject: `🆕 Đơn hàng mới #${donHang.ma_don_hang} - ${formatCurrency(donHang.tong_tien || 0)}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Thông báo đơn hàng mới</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 700px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #28a745 0%, #20c997 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px; font-weight: bold;">🆕 ĐƠN HÀNG MỚI</p>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <p>Xin chào quản trị viên,</p>
            <p style="font-size: 16px; font-weight: bold; color: #28a745;">Có một đơn hàng mới vừa được đặt trên hệ thống!</p>
            
            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="margin-top: 0; color: #28a745;">Thông tin đơn hàng</h3>
              <p><strong>Mã đơn hàng:</strong> <span style="font-size: 18px; font-weight: bold; color: #333;">${donHang.ma_don_hang}</span></p>
              <p><strong>Ngày đặt hàng:</strong> ${formatDate(donHang.ngay_dat_hang)}</p>
              <p><strong>Trạng thái:</strong> <span style="color: #28a745; font-weight: bold;">${donHang.trang_thai}</span></p>
              <p><strong>Tổng tiền:</strong> <span style="font-size: 20px; font-weight: bold; color: #28a745;">${formatCurrency(donHang.tong_tien || 0)}</span></p>
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Thông tin khách hàng</h3>
              <p><strong>Người nhận:</strong> ${donHang.ten_nguoi_nhan}</p>
              <p><strong>Email:</strong> ${donHang.email_nguoi_nhan || 'N/A'}</p>
              <p><strong>Số điện thoại:</strong> ${donHang.sdt_nguoi_nhan}</p>
              <p><strong>Địa chỉ giao hàng:</strong> ${donHang.dia_chi_giao_hang}</p>
              <p><strong>Phương thức vận chuyển:</strong> ${donHang.phuongthucvanchuyen?.ten_phuong_thuc || 'N/A'}</p>
              <p><strong>Phương thức thanh toán:</strong> ${donHang.phuongthucthanhtoan?.ten_phuong_thuc || 'N/A'}</p>
              ${donHang.khachhang ? `<p><strong>Khách hàng:</strong> ${donHang.khachhang.ten_khach_hang || donHang.khachhang.email || 'N/A'} (ID: ${donHang.khachhang.khach_hang_id})</p>` : '<p><strong>Khách hàng:</strong> Khách vãng lai</p>'}
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Chi tiết đơn hàng</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <thead>
                  <tr style="background: #f5f5f5;">
                    <th style="padding: 10px; text-align: left; border-bottom: 2px solid #28a745;">Sản phẩm</th>
                    <th style="padding: 10px; text-align: center; border-bottom: 2px solid #28a745;">Số lượng</th>
                    <th style="padding: 10px; text-align: right; border-bottom: 2px solid #28a745;">Đơn giá</th>
                    <th style="padding: 10px; text-align: right; border-bottom: 2px solid #28a745;">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsList}
                </tbody>
              </table>
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="margin-top: 0; color: #333;">Tổng thanh toán</h3>
              <table style="width: 100%;">
                <tr>
                  <td style="padding: 5px 0;">Tạm tính:</td>
                  <td style="padding: 5px 0; text-align: right;">${formatCurrency(donHang.tam_tinh)}</td>
                </tr>
                <tr>
                  <td style="padding: 5px 0;">Phí vận chuyển:</td>
                  <td style="padding: 5px 0; text-align: right;">${formatCurrency(donHang.phi_van_chuyen || 0)}</td>
                </tr>
                ${(donHang.giam_gia_voucher && donHang.giam_gia_voucher > 0) ? `
                <tr>
                  <td style="padding: 5px 0; color: #28a745;">Giảm giá (Voucher):</td>
                  <td style="padding: 5px 0; text-align: right; color: #28a745;">-${formatCurrency(donHang.giam_gia_voucher)}</td>
                </tr>
                ` : ''}
                ${(donHang.giam_gia_chuyen_khoan && donHang.giam_gia_chuyen_khoan > 0) ? `
                <tr>
                  <td style="padding: 5px 0; color: #28a745;">Giảm giá (Chuyển khoản):</td>
                  <td style="padding: 5px 0; text-align: right; color: #28a745;">-${formatCurrency(parseFloat(donHang.giam_gia_chuyen_khoan))}</td>
                </tr>
                ` : ''}
                <tr style="border-top: 2px solid #28a745; font-size: 18px; font-weight: bold;">
                  <td style="padding: 10px 0;">Tổng cộng:</td>
                  <td style="padding: 10px 0; text-align: right; color: #28a745;">${formatCurrency(donHang.tong_tien || 0)}</td>
                </tr>
              </table>
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/admin/don-hang/${donHang.don_hang_id}" 
                 style="display: inline-block; background: linear-gradient(135deg, #28a745 0%, #20c997 100%); 
                        color: white; padding: 15px 30px; text-decoration: none; 
                        border-radius: 5px; font-weight: bold;">
                Xem và xử lý đơn hàng
              </a>
            </div>

            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 0;"><strong>💡 Lưu ý:</strong> Vui lòng kiểm tra và xử lý đơn hàng này trong thời gian sớm nhất.</p>
            </div>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Email tự động từ hệ thống quản lý.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
🆕 ĐƠN HÀNG MỚI - BookStore

Xin chào quản trị viên,

Có một đơn hàng mới vừa được đặt trên hệ thống!

Thông tin đơn hàng:
- Mã đơn hàng: ${donHang.ma_don_hang}
- Ngày đặt hàng: ${formatDate(donHang.ngay_dat_hang)}
- Trạng thái: ${donHang.trang_thai}
- Tổng tiền: ${formatCurrency(donHang.tong_tien || 0)}

Thông tin khách hàng:
- Người nhận: ${donHang.ten_nguoi_nhan}
- Email: ${donHang.email_nguoi_nhan || 'N/A'}
- Số điện thoại: ${donHang.sdt_nguoi_nhan}
- Địa chỉ: ${donHang.dia_chi_giao_hang}
- Phương thức vận chuyển: ${donHang.phuongthucvanchuyen?.ten_phuong_thuc || 'N/A'}
- Phương thức thanh toán: ${donHang.phuongthucthanhtoan?.ten_phuong_thuc || 'N/A'}

Chi tiết đơn hàng:
${donHang.chitietdonhang?.map(item => `- ${item.sach?.ten_sach || 'N/A'}: ${item.so_luong} x ${formatCurrency(item.gia_luc_mua)} = ${formatCurrency(item.gia_luc_mua * item.so_luong)}`).join('\n') || 'N/A'}

Tổng thanh toán: ${formatCurrency(donHang.tong_tien || 0)}

Xem và xử lý đơn hàng: ${frontendUrl}/admin/don-hang/${donHang.don_hang_id}

© ${new Date().getFullYear()} BookStore
      `,
    };

    if (!transporter) {
      console.log('\n📧 ===== EMAIL NEW ORDER NOTIFICATION TO ADMIN (DEV MODE) =====');
      console.log('To:', adminEmails.join(', '));
      console.log('Order Code:', donHang.ma_don_hang);
      console.log('Total:', formatCurrency(donHang.tong_tien || 0));
      console.log('Status: Email service not configured - email not sent');
      console.log('==========================================\n');
      return false;
    }

    console.log('\n📧 ===== SENDING NEW ORDER NOTIFICATION TO ADMIN =====');
    console.log('To:', adminEmails.join(', '));
    console.log('Order Code:', donHang.ma_don_hang);
    console.log('Subject:', mailOptions.subject);
    console.log('============================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ New order notification email sent to admin successfully!');
    console.log('Message ID:', info.messageId);
    console.log('Response:', info.response || 'No response');
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING NEW ORDER NOTIFICATION TO ADMIN =====');
    console.error('Error Code:', error.code);
    console.error('Error Command:', error.command);
    console.error('Error Response:', error.response);
    console.error('Error Message:', error.message);
    console.error('Full Error:', error);
    console.error('===================================\n');
    // Không throw error để không ảnh hưởng đến việc tạo đơn hàng
    return false;
  }
};

/**
 * Gửi email thông báo sách mới cho người đăng ký nhận tin
 * @param {Object} sach - Thông tin sách mới
 * @returns {Promise<boolean>} - true nếu gửi thành công
 */
export const sendNewBookNotificationToSubscribers = async (sach) => {
  try {
    console.log('\n🔍 ===== KIỂM TRA GỬI EMAIL THÔNG BÁO SÁCH MỚI =====');

    if (!sach) {
      console.error('❌ Không thể gửi email: Thiếu thông tin sách');
      return false;
    }

    console.log('📚 Thông tin sách nhận được:');
    console.log('   - ID:', sach.sach_id);
    console.log('   - Tên:', sach.ten_sach);
    console.log('   - Mã sách:', sach.ma_sach);
    console.log('   - Slug:', sach.slug || 'N/A');
    console.log('   - Giá bán:', sach.gia_ban);

    const transporter = createTransporter();
    const frontendUrl = process.env.FRONTEND_URL || 'https://dh52111411.id.vn';

    console.log('📧 Cấu hình email:');
    console.log('   - Transporter:', transporter ? '✅ Đã cấu hình' : '❌ Chưa cấu hình');
    console.log('   - Frontend URL:', frontendUrl);

    // Lấy danh sách email đăng ký nhận tin (chỉ lấy những email đang hoạt động)
    console.log('🔍 Đang tìm kiếm người đăng ký nhận tin...');

    let subscribers = [];
    try {
      const allSubscribers = await prisma.dangky_nhan_tin.findMany({
        where: {
          trang_thai: true
        },
        select: {
          email: true,
          dang_ky_id: true
        }
      });

      // Filter chỉ lấy những email không null và hợp lệ
      subscribers = allSubscribers.filter(sub => sub.email && typeof sub.email === 'string' && sub.email.trim() !== '');
      console.log(`✅ Tìm thấy ${subscribers.length} người đăng ký nhận tin trong database`);
    } catch (dbError) {
      console.error('❌ Lỗi khi truy vấn database:', dbError);
      console.error('   Chi tiết:', dbError.message);
      return false;
    }

    if (subscribers.length === 0) {
      console.log('');
      console.log('╔════════════════════════════════════════════════════════════════╗');
      console.log('║  ⚠️  KHÔNG CÓ NGƯỜI ĐĂNG KÝ NHẬN TIN                          ║');
      console.log('╚════════════════════════════════════════════════════════════════╝');
      console.log(`📚 Sách: "${sach.ten_sach}" (ID: ${sach.sach_id})`);
      console.log('');
      console.log('❌ Không có người đăng ký nhận tin nào để gửi thông báo sách mới.');
      console.log('');
      console.log('💡 Hãy đảm bảo:');
      console.log('   1. Có người dùng đăng ký nhận tin trên website (trang chủ)');
      console.log('   2. Trạng thái đăng ký là true (trang_thai = true)');
      console.log('   3. Email không null và hợp lệ');
      console.log('');
      console.log('📝 Kiểm tra database:');
      console.log('   SELECT * FROM dangky_nhan_tin WHERE trang_thai = true;');
      console.log('');
      console.log('💡 Gọi endpoint GET /dangky-nhantin/debug để kiểm tra chi tiết');
      console.log('');
      return false;
    }

    const subscriberEmails = subscribers
      .map(sub => sub.email)
      .filter(email => email && typeof email === 'string' && email.trim() !== '');

    if (subscriberEmails.length === 0) {
      console.log('');
      console.log('╔════════════════════════════════════════════════════════════════╗');
      console.log('║  ⚠️  KHÔNG CÓ EMAIL HỢP LỆ                                    ║');
      console.log('╚════════════════════════════════════════════════════════════════╝');
      console.log(`📚 Sách: "${sach.ten_sach}" (ID: ${sach.sach_id})`);
      console.log('');
      console.log('❌ Không có email hợp lệ để gửi thông báo sách mới.');
      console.log('💡 Tất cả email trong danh sách đăng ký đều rỗng hoặc không hợp lệ');
      console.log('');
      console.log('📋 Danh sách subscribers trong database:');
      console.log(JSON.stringify(subscribers, null, 2));
      console.log('');
      console.log('💡 Hãy kiểm tra và cập nhật email trong database');
      console.log('');
      return false;
    }

    console.log(`✅ Sẽ gửi email đến ${subscriberEmails.length} người đăng ký:`);
    subscriberEmails.forEach((email, index) => {
      console.log(`   ${index + 1}. ${email}`);
    });

    // Format số tiền
    const formatCurrency = (amount) => {
      if (amount === null || amount === undefined) {
        return new Intl.NumberFormat('vi-VN', {
          style: 'currency',
          currency: 'VND'
        }).format(0);
      }

      let numericAmount = amount;
      if (typeof amount === 'object' && amount !== null) {
        if (typeof amount.toNumber === 'function') {
          numericAmount = amount.toNumber();
        } else if (typeof amount.toString === 'function') {
          numericAmount = parseFloat(amount.toString()) || 0;
        } else {
          numericAmount = parseFloat(amount) || 0;
        }
      } else {
        numericAmount = parseFloat(amount) || 0;
      }

      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(numericAmount);
    };

    // Format ngày tháng
    const formatDate = (date) => {
      if (!date) return 'N/A';
      return new Date(date).toLocaleDateString('vi-VN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    };

    // Lấy thông tin tác giả (nếu có)
    const tacGiaList = sach.sach_tacgia?.map(st => st.tacgia?.ten_tac_gia).filter(Boolean).join(', ') || 'Đang cập nhật';

    // Lấy ảnh bìa - ưu tiên từ anhsach, nếu không có thì dùng anh_bia_url
    let anhBiaUrl = null;
    if (sach.anhsach && sach.anhsach.length > 0 && sach.anhsach[0]?.url) {
      const url = sach.anhsach[0].url;
      anhBiaUrl = url.startsWith('http') ? url : `${frontendUrl}${url}`;
    } else if (sach.anh_bia_url) {
      anhBiaUrl = sach.anh_bia_url.startsWith('http') ? sach.anh_bia_url : `${frontendUrl}${sach.anh_bia_url}`;
    }

    const mailOptions = {
      from: `"BookStore - Thông báo sách mới" <${process.env.EMAIL_USER}>`,
      to: subscriberEmails.join(', '),
      subject: `📚 Sách mới: ${sach.ten_sach} - BookStore`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Sách mới - ${sach.ten_sach}</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 700px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
            <p style="color: white; margin: 10px 0 0 0; font-size: 18px; font-weight: bold;">🆕 SÁCH MỚI</p>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <p>Xin chào,</p>
            <p style="font-size: 16px; font-weight: bold; color: #667eea;">Chúng tôi vui mừng thông báo có sách mới vừa được thêm vào cửa hàng!</p>
            
            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea;">
              ${anhBiaUrl ? `
                <div style="text-align: center; margin-bottom: 20px;">
                  <img src="${anhBiaUrl}" alt="${sach.ten_sach}" style="max-width: 200px; height: auto; border-radius: 5px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                </div>
              ` : ''}
              <h2 style="margin-top: 0; color: #333; font-size: 24px;">${sach.ten_sach}</h2>
              <p><strong>Mã sách:</strong> ${sach.ma_sach}</p>
              ${sach.mo_ta ? `<p style="color: #666; margin-top: 10px;">${sach.mo_ta.substring(0, 200)}${sach.mo_ta.length > 200 ? '...' : ''}</p>` : ''}
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0;">
              <h3 style="margin-top: 0; color: #333;">Thông tin sách</h3>
              <p><strong>Tác giả:</strong> ${tacGiaList}</p>
              ${sach.ngay_xuat_ban ? `<p><strong>Ngày xuất bản:</strong> ${formatDate(sach.ngay_xuat_ban)}</p>` : ''}
              ${sach.so_trang ? `<p><strong>Số trang:</strong> ${sach.so_trang}</p>` : ''}
              ${sach.trong_luong ? `<p><strong>Trọng lượng:</strong> ${sach.trong_luong}g</p>` : ''}
              ${sach.isbn ? `<p><strong>ISBN:</strong> ${sach.isbn}</p>` : ''}
            </div>

            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="margin-top: 0; color: #333;">Giá bán</h3>
              <p style="font-size: 14px; color: #666; text-decoration: line-through; margin: 5px 0;">Giá bìa: ${formatCurrency(sach.gia_bia)}</p>
              <p style="font-size: 24px; font-weight: bold; color: #28a745; margin: 10px 0;">${formatCurrency(sach.gia_ban)}</p>
              ${sach.so_luong !== null && sach.so_luong !== undefined ? `
                <p style="margin-top: 10px; color: ${sach.so_luong > 0 ? '#28a745' : '#dc3545'};">
                  <strong>Tình trạng:</strong> ${sach.so_luong > 0 ? `Còn hàng (${sach.so_luong} cuốn)` : 'Hết hàng'}
                </p>
              ` : ''}
            </div>

            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/sach/${sach.sach_id}${sach.slug ? `/${sach.slug}` : ''}" 
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); 
                        color: white; padding: 15px 30px; text-decoration: none; 
                        border-radius: 5px; font-weight: bold; font-size: 16px;">
                Xem chi tiết sách
              </a>
              <p style="margin-top: 10px; font-size: 12px; color: #666;">
                Hoặc truy cập: ${frontendUrl}/sach/${sach.sach_id}${sach.slug ? `/${sach.slug}` : ''}
              </p>
            </div>

            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 0;"><strong>💡 Lưu ý:</strong> Đây là email tự động từ hệ thống đăng ký nhận tin. Nếu bạn không muốn nhận email này nữa, vui lòng hủy đăng ký.</p>
            </div>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Email tự động từ hệ thống đăng ký nhận tin.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
🆕 SÁCH MỚI - BookStore

Xin chào,

Chúng tôi vui mừng thông báo có sách mới vừa được thêm vào cửa hàng!

${sach.ten_sach}
Mã sách: ${sach.ma_sach}
Tác giả: ${tacGiaList}
${sach.ngay_xuat_ban ? `Ngày xuất bản: ${formatDate(sach.ngay_xuat_ban)}` : ''}
${sach.so_trang ? `Số trang: ${sach.so_trang}` : ''}

Giá bán: ${formatCurrency(sach.gia_ban)}
${sach.gia_bia ? `Giá bìa: ${formatCurrency(sach.gia_bia)}` : ''}
${sach.so_luong !== null && sach.so_luong !== undefined ? `Tình trạng: ${sach.so_luong > 0 ? `Còn hàng (${sach.so_luong} cuốn)` : 'Hết hàng'}` : ''}

Xem chi tiết sách: ${frontendUrl}/sach/${sach.sach_id}${sach.slug ? `/${sach.slug}` : ''}

© ${new Date().getFullYear()} BookStore
      `,
    };

    if (!transporter) {
      console.error('\n');
      console.error('╔════════════════════════════════════════════════════════════════╗');
      console.error('║  ❌ EMAIL SERVICE CHƯA ĐƯỢC CẤU HÌNH                          ║');
      console.error('╚════════════════════════════════════════════════════════════════╝');
      console.error(`📧 Sẽ gửi đến: ${subscriberEmails.length} người đăng ký`);
      console.error(`📚 Sách: "${sach.ten_sach}" (ID: ${sach.sach_id})`);
      console.error(`💰 Giá: ${formatCurrency(sach.gia_ban)}`);
      console.error('');
      console.error('❌ Email service chưa được cấu hình - email KHÔNG được gửi!');
      console.error('');
      console.error('💡 Hãy cấu hình các biến môi trường sau trong file .env:');
      console.error('   EMAIL_HOST=smtp.gmail.com');
      console.error('   EMAIL_PORT=587');
      console.error('   EMAIL_USER=your-email@gmail.com');
      console.error('   EMAIL_PASS=your-app-password');
      console.error('   FRONTEND_URL=https://dh52111411.id.vn');
      console.error('');
      console.error('⚠️  LƯU Ý QUAN TRỌNG:');
      console.error('   1. Với Gmail, cần dùng App Password (không dùng mật khẩu thường)');
      console.error('   2. Tạo App Password tại: https://myaccount.google.com/apppasswords');
      console.error('   3. Sau khi cấu hình, PHẢI RESTART server để áp dụng thay đổi!');
      console.error('');
      console.error('📋 Kiểm tra cấu hình hiện tại:');
      console.error(`   EMAIL_HOST: ${process.env.EMAIL_HOST || '❌ CHƯA CẤU HÌNH'}`);
      console.error(`   EMAIL_PORT: ${process.env.EMAIL_PORT || '❌ CHƯA CẤU HÌNH'}`);
      console.error(`   EMAIL_USER: ${process.env.EMAIL_USER || '❌ CHƯA CẤU HÌNH'}`);
      console.error(`   EMAIL_PASS: ${process.env.EMAIL_PASS ? '✅ ĐÃ CẤU HÌNH' : '❌ CHƯA CẤU HÌNH'}`);
      console.error(`   FRONTEND_URL: ${process.env.FRONTEND_URL || '❌ CHƯA CẤU HÌNH'}`);
      console.error('');
      console.error('💡 Gọi endpoint GET /dangky-nhantin/debug để kiểm tra chi tiết hệ thống');
      console.error('');
      return false;
    }

    console.log('\n📧 ===== SENDING NEW BOOK NOTIFICATION TO SUBSCRIBERS =====');
    console.log('To:', subscriberEmails.length, 'subscribers');
    console.log('Subscriber emails:', subscriberEmails.join(', '));
    console.log('Book ID:', sach.sach_id);
    console.log('Book:', sach.ten_sach);
    console.log('Book slug:', sach.slug || 'N/A');
    console.log('Book price:', formatCurrency(sach.gia_ban));
    console.log('Book image:', anhBiaUrl || 'No image');
    console.log('Subject:', mailOptions.subject);
    console.log('============================\n');

    // Gửi email cho tất cả người đăng ký
    console.log('📤 Đang gửi email qua SMTP...');
    console.log('   - From:', mailOptions.from);
    console.log('   - To:', subscriberEmails.length, 'người đăng ký');
    console.log('   - Subject:', mailOptions.subject);

    try {
      const info = await transporter.sendMail(mailOptions);

      // Kiểm tra kết quả gửi email
      const acceptedCount = (info.accepted || []).length;
      const rejectedCount = (info.rejected || []).length;

      if (acceptedCount > 0) {
        console.log('\n✅ ===== EMAIL ĐÃ ĐƯỢC GỬI THÀNH CÔNG =====');
        console.log('   - Message ID:', info.messageId);
        console.log('   - Response:', info.response || 'No response');
        console.log('   - Accepted emails:', acceptedCount, '/', subscriberEmails.length);
        console.log('   - Rejected emails:', rejectedCount);
        if (info.accepted && info.accepted.length > 0) {
          console.log('   - Danh sách email đã nhận:', info.accepted.join(', '));
        }
        if (info.rejected && info.rejected.length > 0) {
          console.error('   - Danh sách email bị từ chối:', info.rejected.join(', '));
        }
        console.log('===================================\n');
        return true;
      } else {
        console.error('\n❌ ===== EMAIL KHÔNG ĐƯỢC GỬI =====');
        console.error('   - Tất cả email đều bị từ chối bởi SMTP server');
        console.error('   - Rejected:', info.rejected || []);
        console.error('   - Response:', info.response || 'No response');
        console.error('===================================\n');
        return false;
      }
    } catch (sendError) {
      console.error('\n❌ ===== LỖI KHI GỬI EMAIL QUA SMTP =====');
      console.error('   - Error Code:', sendError.code);
      console.error('   - Error Message:', sendError.message);
      console.error('   - Error Response:', sendError.response);
      console.error('   - Error Command:', sendError.command);
      if (sendError.responseCode) {
        console.error('   - Response Code:', sendError.responseCode);
      }
      console.error('   - Full Error:', sendError);
      console.error('💡 Các nguyên nhân có thể:');
      console.error('   1. Email hoặc mật khẩu không đúng');
      console.error('   2. SMTP server từ chối kết nối');
      console.error('   3. Firewall hoặc network block SMTP port');
      console.error('   4. Gmail cần App Password thay vì mật khẩu thường');
      console.error('===================================\n');
      throw sendError; // Throw lại để catch bên ngoài xử lý
    }
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING NEW BOOK NOTIFICATION =====');
    console.error('📚 Sách:', sach?.ten_sach || 'N/A');
    console.error('📚 ID:', sach?.sach_id || 'N/A');
    console.error('❌ Error Code:', error.code);
    console.error('❌ Error Command:', error.command);
    console.error('❌ Error Response:', error.response);
    console.error('❌ Error Message:', error.message);
    console.error('❌ Error Stack:', error.stack);
    console.error('📋 Full Error:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
    console.error('===================================\n');
    // Không throw error để không ảnh hưởng đến việc tạo sách
    return false;
  }
};
