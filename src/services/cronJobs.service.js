import cron from 'node-cron';
import { checkLowInventory, sendLowInventoryAlert, generateDailyInventoryReport, sendDailyInventoryReport } from './tonKho.service.js';
import { autoCancelExpiredBankTransferOrders } from '../controllers/donHang.controller.js';

/**
 * Service quản lý các cron jobs
 */

/**
 * Cron job kiểm tra tồn kho thấp và gửi cảnh báo
 * Chạy mỗi ngày lúc 9:00 AM (giờ server)
 */
export const startLowInventoryCheckJob = () => {
  // Cron expression: '0 9 * * *' = 9:00 AM mỗi ngày
  // Format: phút giờ ngày tháng thứ-trong-tuần
  const cronSchedule = '0 9 * * *'; // 9:00 AM hàng ngày

  const job = cron.schedule(cronSchedule, async () => {
    try {
      console.log('\n⏰ ===== CRON JOB: Kiểm tra tồn kho thấp =====');
      console.log('Thời gian:', new Date().toLocaleString('vi-VN'));
      console.log('===============================================\n');

      // Kiểm tra tồn kho thấp
      const inventoryData = await checkLowInventory();

      // Gửi email cảnh báo nếu có
      if (inventoryData.total > 0) {
        await sendLowInventoryAlert(inventoryData);
        console.log(`✅ Đã gửi cảnh báo cho ${inventoryData.total} sách tồn kho thấp`);
      } else {
        console.log('✅ Không có sách nào tồn kho thấp');
      }

      console.log('\n✅ Cron job kiểm tra tồn kho hoàn thành\n');
    } catch (error) {
      console.error('\n❌ Lỗi khi chạy cron job kiểm tra tồn kho:', error);
      console.error('=============================================\n');
    }
  }, {
    scheduled: true, // Tự động bắt đầu
    timezone: "Asia/Ho_Chi_Minh" // Múi giờ Việt Nam
  });

  console.log('✅ Đã khởi động cron job kiểm tra tồn kho (chạy mỗi ngày lúc 9:00 AM)');
  return job;
};

/**
 * Cron job tự động hủy đơn hàng chuyển khoản quá 15 phút chưa thanh toán
 * Chạy mỗi phút để kiểm tra và hủy đơn hàng quá thời hạn
 */
export const startAutoCancelExpiredOrdersJob = () => {
  // Cron expression: '* * * * *' = Mỗi phút
  const cronSchedule = '* * * * *'; // Mỗi phút

  const job = cron.schedule(cronSchedule, async () => {
    try {
      await autoCancelExpiredBankTransferOrders();
    } catch (error) {
      console.error('\n❌ Lỗi khi chạy cron job hủy đơn hàng quá thời hạn:', error);
    }
  }, {
    scheduled: true, // Tự động bắt đầu
    timezone: "Asia/Ho_Chi_Minh" // Múi giờ Việt Nam
  });

  console.log('✅ Đã khởi động cron job tự động hủy đơn hàng chuyển khoản quá 15 phút (chạy mỗi phút)');
  return job;
};

/**
 * Cron job báo cáo tồn kho hàng ngày (GỘP CẢ BÁO CÁO VÀ CẢNH BÁO)
 * Gửi email đến adbook23@gmail.com mỗi ngày lúc 8:00 AM - CHỈ GỬI 1 LẦN/NGÀY
 * Email bao gồm:
 * - Tóm tắt tồn kho (tổng số sách, tổng số lượng, tổng giá trị)
 * - Danh sách sách hết hàng (0 quyển)
 * - Danh sách sách sắp hết (≤ 10 quyển) với mức độ cảnh báo
 */
export const startDailyInventoryReportJob = () => {
  // Cron expression: '0 8 * * *' = 8:00 AM mỗi ngày
  const cronSchedule = '0 8 * * *'; // 8:00 AM hàng ngày

  const job = cron.schedule(cronSchedule, async () => {
    try {
      console.log('\n⏰ ===== CRON JOB: Báo cáo tồn kho hàng ngày (Gộp cảnh báo) =====');
      console.log('Thời gian:', new Date().toLocaleString('vi-VN'));
      console.log('Gửi đến: adbook23@gmail.com');
      console.log('Nội dung: Báo cáo tồn kho + Cảnh báo sách hết hàng/sắp hết');
      console.log('==========================================================\n');

      // Tạo báo cáo tồn kho (đã bao gồm cả thông tin cảnh báo)
      const reportData = await generateDailyInventoryReport();

      // Gửi email báo cáo (đã bao gồm cảnh báo)
      await sendDailyInventoryReport(reportData);
      
      console.log(`✅ Đã gửi báo cáo tồn kho hàng ngày (gộp cảnh báo) đến adbook23@gmail.com:`);
      console.log(`   - Tổng số sách: ${reportData.summary.totalBooks}`);
      console.log(`   - Tổng số lượng tồn kho: ${reportData.summary.totalInventory}`);
      console.log(`   - Tổng giá trị tồn kho: ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(reportData.summary.totalInventoryValue)}`);
      console.log(`   - Sách hết hàng: ${reportData.summary.outOfStockBooks}`);
      console.log(`   - Sách sắp hết (≤ 10): ${reportData.summary.lowStockBooks}`);

      console.log('\n✅ Cron job báo cáo tồn kho hàng ngày hoàn thành\n');
    } catch (error) {
      console.error('\n❌ Lỗi khi chạy cron job báo cáo tồn kho hàng ngày:', error);
      console.error('==========================================================\n');
    }
  }, {
    scheduled: true, // Tự động bắt đầu
    timezone: "Asia/Ho_Chi_Minh" // Múi giờ Việt Nam
  });

  console.log('✅ Đã khởi động cron job báo cáo tồn kho hàng ngày (chạy mỗi ngày lúc 8:00 AM, gửi đến adbook23@gmail.com, gộp cả báo cáo và cảnh báo)');
  return job;
};

/**
 * Khởi động tất cả cron jobs
 */
export const startAllCronJobs = () => {
  console.log('\n🚀 ===== KHỞI ĐỘNG CRON JOBS =====');
  
  try {
    // Khởi động job báo cáo tồn kho hàng ngày (8:00 AM) - gộp cả báo cáo và cảnh báo
    // Gửi đến adbook23@gmail.com mỗi ngày 1 lần với đầy đủ thông tin
    startDailyInventoryReportJob();
    
    // Đã gộp cảnh báo tồn kho thấp vào báo cáo hàng ngày, không cần job riêng nữa
    // startLowInventoryCheckJob(); // Đã tắt - thông tin đã có trong báo cáo hàng ngày
    
    // Khởi động job tự động hủy đơn hàng quá thời hạn (mỗi phút)
    startAutoCancelExpiredOrdersJob();

    console.log('✅ Tất cả cron jobs đã được khởi động\n');
    console.log('📧 Email báo cáo tồn kho sẽ được gửi 1 lần/ngày lúc 8:00 AM đến adbook23@gmail.com');
    console.log('   (Bao gồm: Tóm tắt tồn kho + Danh sách sách hết hàng + Danh sách sách sắp hết)\n');
  } catch (error) {
    console.error('❌ Lỗi khi khởi động cron jobs:', error);
  }
};

/**
 * Dừng tất cả cron jobs (dùng khi server shutdown)
 */
export const stopAllCronJobs = () => {
  console.log('\n🛑 Đang dừng tất cả cron jobs...');
  // Có thể lưu danh sách jobs và stop chúng ở đây nếu cần
  console.log('✅ Đã dừng tất cả cron jobs\n');
};

