import dotenv from 'dotenv';
import { generateDailyInventoryReport, sendDailyInventoryReport } from './src/services/tonKho.service.js';

// Load environment variables
dotenv.config();

async function testEmail() {
  try {
    console.log('\n📧 ===== TEST GỬI EMAIL BÁO CÁO TỒN KHO =====\n');
    
    // Kiểm tra cấu hình email
    console.log('📋 Kiểm tra cấu hình email:');
    console.log('   EMAIL_HOST:', process.env.EMAIL_HOST || '❌ CHƯA CẤU HÌNH');
    console.log('   EMAIL_PORT:', process.env.EMAIL_PORT || '❌ CHƯA CẤU HÌNH');
    console.log('   EMAIL_USER:', process.env.EMAIL_USER || '❌ CHƯA CẤU HÌNH');
    console.log('   EMAIL_PASS:', process.env.EMAIL_PASS ? '✅ ĐÃ CẤU HÌNH' : '❌ CHƯA CẤU HÌNH');
    console.log('');
    
    if (!process.env.EMAIL_HOST || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error('❌ Vui lòng cấu hình EMAIL_HOST, EMAIL_USER, EMAIL_PASS trong file .env');
      process.exit(1);
    }
    
    console.log('✅ Đang tạo báo cáo tồn kho...');
    const reportData = await generateDailyInventoryReport();
    
    console.log('📊 Thông tin báo cáo:');
    console.log('   - Tổng số sách:', reportData.summary.totalBooks);
    console.log('   - Tổng số lượng tồn kho:', reportData.summary.totalInventory);
    console.log('   - Tổng giá trị tồn kho:', new Intl.NumberFormat('vi-VN', { 
      style: 'currency', 
      currency: 'VND' 
    }).format(reportData.summary.totalInventoryValue));
    console.log('   - Sách hết hàng:', reportData.summary.outOfStockBooks);
    console.log('   - Sách tồn kho thấp:', reportData.summary.lowStockBooks);
    console.log('');
    
    console.log('📧 Đang gửi email đến adbook23@gmail.com...');
    const emailSent = await sendDailyInventoryReport(reportData);
    
    if (emailSent) {
      console.log('\n✅ ✅ ✅ EMAIL ĐÃ ĐƯỢC GỬI THÀNH CÔNG! ✅ ✅ ✅');
      console.log('📬 Đã gửi đến: adbook23@gmail.com');
      console.log('⏰ Thời gian:', new Date().toLocaleString('vi-VN'));
      console.log('\n💡 Vui lòng kiểm tra hộp thư đến của adbook23@gmail.com\n');
    } else {
      console.log('\n⚠️ Email không được gửi (có thể do chưa cấu hình email)\n');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Lỗi khi test gửi email:');
    console.error(error);
    process.exit(1);
  }
}

testEmail();

