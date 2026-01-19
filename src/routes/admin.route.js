import express from "express";
import { loginAdmin, verifyAdminToken, logoutAdmin, getCurrentAdmin, getDashboardStats, updateAdminEmail, getPublicStats, getMonthsWithRevenue } from "../controllers/admin.controller.js";
import { generateDailyInventoryReport, sendDailyInventoryReport } from "../services/tonKho.service.js";
import { authenticateAdmin } from "../middleware/auth.js";

const adminRouter = express.Router();

// Public routes (không cần xác thực)
adminRouter.post("/login", loginAdmin);
adminRouter.get("/public-stats", getPublicStats);
// Test báo cáo tồn kho (public route để test dễ dàng)
adminRouter.get("/test-inventory-report", async (req, res) => {
  try {
    console.log('\n📊 ===== TEST: Tạo báo cáo tồn kho =====');
    
    // Tạo báo cáo
    const reportData = await generateDailyInventoryReport();
    
    // Gửi email báo cáo đến adbook23@gmail.com
    const emailSent = await sendDailyInventoryReport(reportData);
    
    return res.status(200).json({
      message: "Đã tạo và gửi báo cáo tồn kho thành công đến adbook23@gmail.com",
      success: true,
      emailSent: emailSent,
      data: {
        reportDate: reportData.reportDate,
        summary: reportData.summary
      }
    });
  } catch (error) {
    console.error('Lỗi khi test báo cáo tồn kho:', error);
    return res.status(500).json({
      message: "Lỗi khi tạo báo cáo tồn kho",
      success: false,
      error: error.message
    });
  }
});

// Áp dụng middleware xác thực cho tất cả routes còn lại
adminRouter.use(authenticateAdmin);

// Protected routes (cần xác thực)
adminRouter.get("/verify", verifyAdminToken);
adminRouter.post("/logout", logoutAdmin);
adminRouter.get("/profile", getCurrentAdmin);
adminRouter.patch("/profile/email", updateAdminEmail); // Cập nhật email admin
adminRouter.get("/stats", getDashboardStats);
adminRouter.get("/months-with-revenue", getMonthsWithRevenue); // Lấy danh sách tháng có doanh thu


export default adminRouter;
