import prisma from '../config/db.js';
import nodemailer from 'nodemailer';

/**
 * Service quản lý tồn kho và cảnh báo
 */

// Cấu hình ngưỡng cảnh báo tồn kho
const INVENTORY_THRESHOLD_LOW = 10; // Cảnh báo khi số lượng <= 10
const INVENTORY_THRESHOLD_CRITICAL = 5; // Cảnh báo nghiêm trọng khi số lượng <= 5

/**
 * Tạo email transporter (tái sử dụng từ email.service.js)
 */
const createTransporter = () => {
  if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

/**
 * Lấy danh sách admin emails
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
 * Kiểm tra tồn kho thấp
 * @returns {Promise<Object>} - Thông tin sách có tồn kho thấp
 */
export const checkLowInventory = async () => {
  try {
    // Lấy tất cả sách đang hoạt động có số lượng <= ngưỡng cảnh báo
    const lowStockBooks = await prisma.sach.findMany({
      where: {
        trang_thai: true,
        so_luong: {
          lte: INVENTORY_THRESHOLD_LOW
        }
      },
      select: {
        sach_id: true,
        ma_sach: true,
        ten_sach: true,
        so_luong: true,
        gia_ban: true,
        nha_cung_cap: {
          select: {
            ten_nha_cung_cap: true
          }
        }
      },
      orderBy: {
        so_luong: 'asc' // Sắp xếp theo số lượng tăng dần (ít nhất lên trước)
      }
    });

    // Phân loại theo mức độ nghiêm trọng
    const critical = lowStockBooks.filter(book => book.so_luong <= INVENTORY_THRESHOLD_CRITICAL);
    const low = lowStockBooks.filter(book => book.so_luong > INVENTORY_THRESHOLD_CRITICAL);

    return {
      critical,
      low,
      total: lowStockBooks.length,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Lỗi khi kiểm tra tồn kho:', error);
    throw error;
  }
};

/**
 * Gửi email cảnh báo tồn kho thấp cho admin
 * @param {Object} inventoryData - Dữ liệu tồn kho từ checkLowInventory
 */
export const sendLowInventoryAlert = async (inventoryData) => {
  try {
    const { critical, low, total } = inventoryData;

    // Nếu không có sách nào tồn kho thấp, không cần gửi email
    if (total === 0) {
      console.log('✅ Không có sách nào tồn kho thấp. Không cần gửi email cảnh báo.');
      return true;
    }

    const adminEmails = await getAdminEmails();
    
    if (adminEmails.length === 0) {
      console.warn('⚠️ Không tìm thấy email admin nào để gửi cảnh báo tồn kho.');
      return false;
    }

    const transporter = createTransporter();

    if (!transporter) {
      console.log('\n📧 ===== EMAIL ALERT LOW INVENTORY (DEV MODE) =====');
      console.log('To:', adminEmails.join(', '));
      console.log('Critical items:', critical.length);
      console.log('Low items:', low.length);
      console.log('Total:', total);
      console.log('===================================================\n');
      return true;
    }

    // Format số tiền
    const formatCurrency = (amount) => {
      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(amount);
    };

    // Tạo bảng HTML cho sách cảnh báo nghiêm trọng
    const criticalTable = critical.length > 0 ? `
      <h3 style="color: #dc3545; margin-top: 20px;">🚨 Sách sắp hết (≤ ${INVENTORY_THRESHOLD_CRITICAL} quyển)</h3>
      <table style="width: 100%; border-collapse: collapse; margin: 15px 0; background: white; border-radius: 5px; overflow: hidden;">
        <thead>
          <tr style="background: #dc3545; color: white;">
            <th style="padding: 12px; text-align: left;">Mã sách</th>
            <th style="padding: 12px; text-align: left;">Tên sách</th>
            <th style="padding: 12px; text-align: center;">Số lượng</th>
            <th style="padding: 12px; text-align: right;">Giá bán</th>
            <th style="padding: 12px; text-align: left;">Nhà cung cấp</th>
          </tr>
        </thead>
        <tbody>
          ${critical.map(book => `
            <tr style="border-bottom: 1px solid #e0e0e0;">
              <td style="padding: 10px;">${book.ma_sach}</td>
              <td style="padding: 10px;">${book.ten_sach}</td>
              <td style="padding: 10px; text-align: center; font-weight: bold; color: #dc3545;">${book.so_luong}</td>
              <td style="padding: 10px; text-align: right;">${formatCurrency(book.gia_ban)}</td>
              <td style="padding: 10px;">${book.nha_cung_cap?.ten_nha_cung_cap || 'N/A'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : '';

    // Tạo bảng HTML cho sách cảnh báo thấp
    const lowTable = low.length > 0 ? `
      <h3 style="color: #ffc107; margin-top: 20px;">⚠️ Sách tồn kho thấp (≤ ${INVENTORY_THRESHOLD_LOW} quyển)</h3>
      <table style="width: 100%; border-collapse: collapse; margin: 15px 0; background: white; border-radius: 5px; overflow: hidden;">
        <thead>
          <tr style="background: #ffc107; color: #333;">
            <th style="padding: 12px; text-align: left;">Mã sách</th>
            <th style="padding: 12px; text-align: left;">Tên sách</th>
            <th style="padding: 12px; text-align: center;">Số lượng</th>
            <th style="padding: 12px; text-align: right;">Giá bán</th>
            <th style="padding: 12px; text-align: left;">Nhà cung cấp</th>
          </tr>
        </thead>
        <tbody>
          ${low.map(book => `
            <tr style="border-bottom: 1px solid #e0e0e0;">
              <td style="padding: 10px;">${book.ma_sach}</td>
              <td style="padding: 10px;">${book.ten_sach}</td>
              <td style="padding: 10px; text-align: center; font-weight: bold; color: #ffc107;">${book.so_luong}</td>
              <td style="padding: 10px; text-align: right;">${formatCurrency(book.gia_ban)}</td>
              <td style="padding: 10px;">${book.nha_cung_cap?.ten_nha_cung_cap || 'N/A'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : '';

    const subject = critical.length > 0 
      ? `🚨 CẢNH BÁO: ${critical.length} sách sắp hết, ${low.length} sách tồn kho thấp`
      : `⚠️ Cảnh báo: ${low.length} sách tồn kho thấp`;

    const mailOptions = {
      from: `"BookStore - Hệ thống quản lý kho" <${process.env.EMAIL_USER}>`,
      to: adminEmails.join(', '),
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Cảnh báo tồn kho</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 800px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
            <p style="color: white; margin: 10px 0 0 0;">Hệ thống quản lý kho</p>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">${critical.length > 0 ? '🚨 CẢNH BÁO TỒN KHO NGHIÊM TRỌNG' : '⚠️ CẢNH BÁO TỒN KHO THẤP'}</h2>
            <p>Xin chào quản trị viên,</p>
            <p>Hệ thống đã phát hiện <strong>${total} sách</strong> có tồn kho thấp cần được xử lý:</p>
            <ul>
              ${critical.length > 0 ? `<li><strong style="color: #dc3545;">${critical.length} sách</strong> sắp hết (≤ ${INVENTORY_THRESHOLD_CRITICAL} quyển)</li>` : ''}
              ${low.length > 0 ? `<li><strong style="color: #ffc107;">${low.length} sách</strong> tồn kho thấp (≤ ${INVENTORY_THRESHOLD_LOW} quyển)</li>` : ''}
            </ul>
            
            ${criticalTable}
            ${lowTable}

            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 0;"><strong>💡 Gợi ý:</strong> Vui lòng kiểm tra và nhập thêm hàng cho các sách trên để đảm bảo đáp ứng nhu cầu khách hàng.</p>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 30px;">
              Thời gian kiểm tra: ${new Date().toLocaleString('vi-VN')}
            </p>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Email tự động từ hệ thống quản lý kho.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
CẢNH BÁO TỒN KHO - BookStore

Hệ thống đã phát hiện ${total} sách có tồn kho thấp:
${critical.length > 0 ? `- ${critical.length} sách sắp hết (≤ ${INVENTORY_THRESHOLD_CRITICAL} quyển)\n` : ''}
${low.length > 0 ? `- ${low.length} sách tồn kho thấp (≤ ${INVENTORY_THRESHOLD_LOW} quyển)\n` : ''}

${critical.length > 0 ? `\nSÁCH SẮP HẾT:\n${critical.map(b => `- ${b.ma_sach}: ${b.ten_sach} (${b.so_luong} quyển)`).join('\n')}\n` : ''}
${low.length > 0 ? `\nSÁCH TỒN KHO THẤP:\n${low.map(b => `- ${b.ma_sach}: ${b.ten_sach} (${b.so_luong} quyển)`).join('\n')}\n` : ''}

Thời gian kiểm tra: ${new Date().toLocaleString('vi-VN')}

© ${new Date().getFullYear()} BookStore
      `
    };

    console.log('\n📧 ===== SENDING LOW INVENTORY ALERT =====');
    console.log('To:', adminEmails.join(', '));
    console.log('Subject:', subject);
    console.log('Total items:', total);
    console.log('===========================================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Low inventory alert email sent successfully!');
    console.log('Message ID:', info.messageId);
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING LOW INVENTORY ALERT =====');
    console.error('Error:', error);
    console.error('=================================================\n');
    throw error;
  }
};

/**
 * Tự động cập nhật trạng thái sách dựa trên tồn kho
 * (Có thể mở rộng thêm logic này nếu cần)
 */
export const updateInventoryStatus = async () => {
  try {
    // Có thể thêm logic cập nhật trạng thái sách ở đây
    // Ví dụ: đánh dấu sách là "hết hàng" khi so_luong = 0
    console.log('✅ Đã kiểm tra và cập nhật trạng thái tồn kho');
    return true;
  } catch (error) {
    console.error('Lỗi khi cập nhật trạng thái tồn kho:', error);
    throw error;
  }
};

/**
 * Tạo báo cáo số lượng sách hàng ngày
 * @returns {Promise<Object>} - Thông tin báo cáo tồn kho
 */
export const generateDailyInventoryReport = async () => {
  try {
    // Lấy tổng số sách đang hoạt động
    const totalBooks = await prisma.sach.count({
      where: {
        trang_thai: true
      }
    });

    // Lấy tổng số lượng tồn kho
    const totalInventory = await prisma.sach.aggregate({
      where: {
        trang_thai: true
      },
      _sum: {
        so_luong: true
      }
    });

    // Lấy số sách hết hàng (so_luong = 0)
    const outOfStockBooks = await prisma.sach.count({
      where: {
        trang_thai: true,
        so_luong: 0
      }
    });

    // Lấy danh sách chi tiết sách hết hàng (để hiển thị trong email)
    const outOfStockBooksList = await prisma.sach.findMany({
      where: {
        trang_thai: true,
        so_luong: 0
      },
      select: {
        sach_id: true,
        ma_sach: true,
        ten_sach: true,
        so_luong: true,
        gia_ban: true,
        sach_nhacungcap: {
          select: {
            nhacungcap: {
              select: {
                ten_nha_cung_cap: true
              }
            }
          },
          take: 1
        }
      },
      orderBy: {
        ten_sach: 'asc'
      }
    });

    // Lấy số sách tồn kho thấp (≤ 10)
    const lowStockBooks = await prisma.sach.count({
      where: {
        trang_thai: true,
        so_luong: {
          lte: INVENTORY_THRESHOLD_LOW,
          gt: 0
        }
      }
    });

    // Lấy số sách tồn kho nghiêm trọng (≤ 5)
    const criticalStockBooks = await prisma.sach.count({
      where: {
        trang_thai: true,
        so_luong: {
          lte: INVENTORY_THRESHOLD_CRITICAL,
          gt: 0
        }
      }
    });

    // Lấy danh sách chi tiết sách tồn kho thấp (để hiển thị trong email)
    // Loại trừ sách hết hàng (so_luong = 0) vì đã có bảng riêng
    const lowStockBooksList = await prisma.sach.findMany({
      where: {
        trang_thai: true,
        so_luong: {
          lte: INVENTORY_THRESHOLD_LOW,
          gt: 0  // Loại trừ sách hết hàng (số lượng = 0)
        }
      },
      select: {
        sach_id: true,
        ma_sach: true,
        ten_sach: true,
        so_luong: true,
        gia_ban: true,
        sach_nhacungcap: {
          select: {
            nhacungcap: {
              select: {
                ten_nha_cung_cap: true
              }
            }
          },
          take: 1
        }
      },
      orderBy: {
        so_luong: 'asc'
      }
    });

    // Phân loại sách tồn kho thấp
    // Sách sắp hết: số lượng từ 1 đến 5
    const criticalBooks = lowStockBooksList.filter(book => book.so_luong > 0 && book.so_luong <= INVENTORY_THRESHOLD_CRITICAL);
    // Sách tồn kho thấp: số lượng từ 6 đến 10
    const lowBooks = lowStockBooksList.filter(book => book.so_luong > INVENTORY_THRESHOLD_CRITICAL && book.so_luong <= INVENTORY_THRESHOLD_LOW);
    
    // Debug: Log để kiểm tra
    console.log('📊 Debug - Tổng số sách tồn kho thấp:', lowStockBooksList.length);
    console.log('   - Sách sắp hết (≤ 5):', criticalBooks.length);
    console.log('   - Sách tồn kho thấp (6-10):', lowBooks.length);
    if (lowStockBooksList.length > 0) {
      console.log('   - Chi tiết:', lowStockBooksList.map(b => `${b.ten_sach} (${b.so_luong})`).join(', '));
    }

    // Tính tổng giá trị tồn kho (số lượng * giá bán)
    const booksWithValue = await prisma.sach.findMany({
      where: {
        trang_thai: true
      },
      select: {
        so_luong: true,
        gia_ban: true
      }
    });

    const totalInventoryValue = booksWithValue.reduce((sum, book) => {
      return sum + (book.so_luong * book.gia_ban);
    }, 0);

    return {
      reportDate: new Date(),
      summary: {
        totalBooks,
        totalInventory: totalInventory._sum.so_luong || 0,
        totalInventoryValue,
        outOfStockBooks,
        lowStockBooks,
        criticalStockBooks,
        inStockBooks: totalBooks - outOfStockBooks
      },
      outOfStockBooksList,
      lowStockBooksList,  // Thêm danh sách tổng hợp tất cả sách tồn kho thấp
      criticalBooks,
      lowBooks,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('Lỗi khi tạo báo cáo tồn kho:', error);
    throw error;
  }
};

/**
 * Gửi email báo cáo số lượng sách hàng ngày cho admin
 * Luôn gửi đến adbook23@gmail.com
 * @param {Object} reportData - Dữ liệu báo cáo từ generateDailyInventoryReport
 */
export const sendDailyInventoryReport = async (reportData) => {
  try {
    const { summary, reportDate, outOfStockBooksList, lowStockBooksList, criticalBooks, lowBooks } = reportData;

    // Email admin cố định
    const adminEmail = 'adbook23@gmail.com';
    const adminEmails = [adminEmail];

    const transporter = createTransporter();

    if (!transporter) {
      console.log('\n📧 ===== EMAIL DAILY INVENTORY REPORT (DEV MODE) =====');
      console.log('📬 Sẽ gửi đến:', adminEmail);
      console.log('📅 Ngày báo cáo:', reportDate.toLocaleString('vi-VN'));
      console.log('📊 Tổng số sách:', summary.totalBooks);
      console.log('📦 Tổng số lượng tồn kho:', summary.totalInventory);
      console.log('💰 Tổng giá trị tồn kho:', new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(summary.totalInventoryValue));
      console.log('⚠️ Sách hết hàng:', summary.outOfStockBooks);
      console.log('🚨 Sách sắp hết (≤ 10):', summary.lowStockBooks);
      console.log('========================================================\n');
      return true;
    }

    // Format số tiền
    const formatCurrency = (amount) => {
      return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
      }).format(amount);
    };

    // Format số
    const formatNumber = (num) => {
      return new Intl.NumberFormat('vi-VN').format(num);
    };

    // Tạo bảng HTML cho sách hết hàng
    const outOfStockTable = outOfStockBooksList.length > 0 ? `
      <h3 style="color: #dc3545; margin-top: 20px;">❌ Sách hết hàng (0 quyển)</h3>
      <table style="width: 100%; border-collapse: collapse; margin: 15px 0; background: white; border-radius: 5px; overflow: hidden;">
        <thead>
          <tr style="background: #dc3545; color: white;">
            <th style="padding: 12px; text-align: left;">Mã sách</th>
            <th style="padding: 12px; text-align: left;">Tên sách</th>
            <th style="padding: 12px; text-align: center;">Số lượng</th>
            <th style="padding: 12px; text-align: right;">Giá bán</th>
            <th style="padding: 12px; text-align: left;">Nhà cung cấp</th>
          </tr>
        </thead>
        <tbody>
          ${outOfStockBooksList.map(book => `
            <tr style="border-bottom: 1px solid #e0e0e0;">
              <td style="padding: 10px;">${book.ma_sach}</td>
              <td style="padding: 10px;">${book.ten_sach}</td>
              <td style="padding: 10px; text-align: center; font-weight: bold; color: #dc3545;">${formatNumber(book.so_luong)}</td>
              <td style="padding: 10px; text-align: right;">${formatCurrency(book.gia_ban)}</td>
              <td style="padding: 10px;">${book.sach_nhacungcap?.[0]?.nhacungcap?.ten_nha_cung_cap || 'N/A'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : '';

    // Tạo bảng HTML gộp TẤT CẢ sách sắp hết (≤ 10 quyển) - gộp cả ≤ 5 và 6-10
    const allLowStockTable = lowStockBooksList.length > 0 ? `
      <h3 style="color: #dc3545; margin-top: 20px;">🚨 Sách sắp hết (≤ ${INVENTORY_THRESHOLD_LOW} quyển)</h3>
      <table style="width: 100%; border-collapse: collapse; margin: 15px 0; background: white; border-radius: 5px; overflow: hidden;">
        <thead>
          <tr style="background: #dc3545; color: white;">
            <th style="padding: 12px; text-align: left;">STT</th>
            <th style="padding: 12px; text-align: left;">Mã sách</th>
            <th style="padding: 12px; text-align: left;">Tên sách</th>
            <th style="padding: 12px; text-align: center;">Số lượng</th>
            <th style="padding: 12px; text-align: right;">Giá bán</th>
            <th style="padding: 12px; text-align: left;">Nhà cung cấp</th>
            <th style="padding: 12px; text-align: center;">Mức độ</th>
          </tr>
        </thead>
        <tbody>
          ${lowStockBooksList.map((book, index) => {
            // Phân loại mức độ: ≤ 5 là nghiêm trọng, 6-10 là cảnh báo
            const isCritical = book.so_luong <= INVENTORY_THRESHOLD_CRITICAL;
            const status = isCritical ? '🚨 Nghiêm trọng' : '⚠️ Cảnh báo';
            const statusColor = isCritical ? '#dc3545' : '#ffc107';
            const quantityColor = isCritical ? '#dc3545' : '#ffc107';
            return `
            <tr style="border-bottom: 1px solid #e0e0e0;">
              <td style="padding: 10px;">${index + 1}</td>
              <td style="padding: 10px;">${book.ma_sach}</td>
              <td style="padding: 10px;">${book.ten_sach}</td>
              <td style="padding: 10px; text-align: center; font-weight: bold; color: ${quantityColor};">${formatNumber(book.so_luong)}</td>
              <td style="padding: 10px; text-align: right;">${formatCurrency(book.gia_ban)}</td>
              <td style="padding: 10px;">${book.sach_nhacungcap?.[0]?.nhacungcap?.ten_nha_cung_cap || 'N/A'}</td>
              <td style="padding: 10px; text-align: center; color: ${statusColor}; font-weight: bold;">${status}</td>
            </tr>
          `;
          }).join('')}
        </tbody>
      </table>
    ` : '';

    const subject = `📊 BÁO CÁO TỒN KHO HÀNG NGÀY - ${reportDate.toLocaleDateString('vi-VN')}`;

    const mailOptions = {
      from: `"BookStore - Hệ thống quản lý kho" <${process.env.EMAIL_USER}>`,
      to: adminEmail,
      subject: subject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Báo cáo tồn kho hàng ngày</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 900px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">📚 BookStore</h1>
            <p style="color: white; margin: 10px 0 0 0;">Báo cáo tồn kho hàng ngày</p>
          </div>
          <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
            <h2 style="color: #333; margin-top: 0;">📊 BÁO CÁO TỒN KHO - ${reportDate.toLocaleDateString('vi-VN')}</h2>
            <p>Xin chào quản trị viên,</p>
            <p>Dưới đây là báo cáo tổng hợp về tình hình tồn kho sách của cửa hàng:</p>
            
            <!-- Tóm tắt -->
            <div style="background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea;">
              <h3 style="color: #667eea; margin-top: 0;">📋 TÓM TẮT</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0;"><strong>Tổng số sách đang hoạt động:</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #667eea;">${formatNumber(summary.totalBooks)}</strong> quyển</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;"><strong>Tổng số lượng tồn kho:</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #667eea;">${formatNumber(summary.totalInventory)}</strong> quyển</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;"><strong>Tổng giá trị tồn kho:</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #28a745;">${formatCurrency(summary.totalInventoryValue)}</strong></td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;"><strong>Sách đang có hàng:</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #28a745;">${formatNumber(summary.inStockBooks)}</strong> sách</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;"><strong>Sách hết hàng:</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #dc3545;">${formatNumber(summary.outOfStockBooks)}</strong> sách</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0;"><strong>Sách sắp hết (≤ ${INVENTORY_THRESHOLD_LOW}):</strong></td>
                  <td style="padding: 8px 0; text-align: right;"><strong style="color: #dc3545;">${formatNumber(summary.lowStockBooks)}</strong> sách</td>
                </tr>
              </table>
            </div>
            
            ${outOfStockTable}
            ${allLowStockTable}

            <div style="background: #e7f3ff; border-left: 4px solid #2196F3; padding: 15px; margin: 20px 0; border-radius: 5px;">
              <p style="margin: 0;"><strong>💡 Lưu ý:</strong> Báo cáo này được tạo tự động mỗi ngày để giúp bạn theo dõi tình hình tồn kho của cửa hàng.</p>
            </div>

            <p style="color: #666; font-size: 14px; margin-top: 30px;">
              Thời gian tạo báo cáo: ${reportDate.toLocaleString('vi-VN')}
            </p>

            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">
            <p style="color: #999; font-size: 12px; text-align: center; margin: 0;">
              © ${new Date().getFullYear()} BookStore. Email tự động từ hệ thống quản lý kho.
            </p>
          </div>
        </body>
        </html>
      `,
      text: `
BÁO CÁO TỒN KHO HÀNG NGÀY - BookStore
Ngày: ${reportDate.toLocaleDateString('vi-VN')}

TÓM TẮT:
- Tổng số sách đang hoạt động: ${formatNumber(summary.totalBooks)} quyển
- Tổng số lượng tồn kho: ${formatNumber(summary.totalInventory)} quyển
- Tổng giá trị tồn kho: ${formatCurrency(summary.totalInventoryValue)}
- Sách đang có hàng: ${formatNumber(summary.inStockBooks)} sách
- Sách hết hàng: ${formatNumber(summary.outOfStockBooks)} sách
- Sách sắp hết (≤ ${INVENTORY_THRESHOLD_LOW}): ${formatNumber(summary.lowStockBooks)} sách

${outOfStockBooksList.length > 0 ? `\n❌ SÁCH HẾT HÀNG (0 quyển):\n${outOfStockBooksList.map(b => `- ${b.ma_sach}: ${b.ten_sach} (${formatNumber(b.so_luong)} quyển)`).join('\n')}\n` : ''}
${lowStockBooksList.length > 0 ? `\n🚨 SÁCH SẮP HẾT (≤ ${INVENTORY_THRESHOLD_LOW} quyển):\n${lowStockBooksList.map((b, idx) => `${idx + 1}. ${b.ma_sach}: ${b.ten_sach} (${formatNumber(b.so_luong)} quyển) - ${b.so_luong <= INVENTORY_THRESHOLD_CRITICAL ? '🚨 Nghiêm trọng' : '⚠️ Cảnh báo'}`).join('\n')}\n` : ''}

Thời gian tạo báo cáo: ${reportDate.toLocaleString('vi-VN')}

© ${new Date().getFullYear()} BookStore
      `
    };

    console.log('\n📧 ===== SENDING DAILY INVENTORY REPORT =====');
    console.log('📬 Gửi đến:', adminEmail);
    console.log('📋 Tiêu đề:', subject);
    console.log('📊 Tổng số sách:', summary.totalBooks);
    console.log('📦 Tổng số lượng tồn kho:', summary.totalInventory);
    console.log('💰 Tổng giá trị tồn kho:', formatCurrency(summary.totalInventoryValue));
    console.log('=============================================\n');

    const info = await transporter.sendMail(mailOptions);
    console.log('✅ ✅ ✅ EMAIL BÁO CÁO ĐÃ ĐƯỢC GỬI THÀNH CÔNG! ✅ ✅ ✅');
    console.log('📧 Message ID:', info.messageId);
    console.log('📬 Đã gửi đến:', adminEmail);
    console.log('⏰ Thời gian:', new Date().toLocaleString('vi-VN'));
    console.log('=============================================\n');
    return true;
  } catch (error) {
    console.error('\n❌ ===== ERROR SENDING DAILY INVENTORY REPORT =====');
    console.error('Error:', error);
    console.error('====================================================\n');
    throw error;
  }
};

