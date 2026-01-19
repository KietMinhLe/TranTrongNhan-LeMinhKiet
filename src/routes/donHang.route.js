import express from 'express';
import { getAllDonHang, getDonHangById, createDonHang, updateDonHang, deleteDonHang, cancelDonHang } from '../controllers/donHang.controller.js';
import { authenticateUser, authenticateUserOptional } from '../middleware/auth.js';

const donHangRouter = express.Router();


donHangRouter.get("/", getAllDonHang);
donHangRouter.get("/:id", getDonHangById);
// Route tạo đơn hàng: có thể đăng nhập hoặc không (optional auth)
// Nếu có token, sẽ lấy khach_hang_id từ req.user.id (hỗ trợ Google/Facebook login)
// Nếu không có token, lấy từ req.body.khach_hang_id (có thể null)
donHangRouter.post("/", authenticateUserOptional, createDonHang);
donHangRouter.put("/:id", updateDonHang);
donHangRouter.delete("/:id", deleteDonHang);

// Route hủy đơn hàng (chỉ user đã đăng nhập)
donHangRouter.patch("/:id/cancel", authenticateUser, cancelDonHang);

export default donHangRouter;