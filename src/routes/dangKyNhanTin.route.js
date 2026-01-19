import express from "express";
import {
    dangKyNhanTin,
    huyDangKyNhanTin,
    kiemTraDangKy,
    getAllDangKy
} from "../controllers/dangKyNhanTin.controller.js";
import { authenticateAdmin } from "../middleware/auth.js";

const dangKyNhanTinRouter = express.Router();

// ============ PUBLIC ROUTES (không cần xác thực) ============
dangKyNhanTinRouter.post("/dang-ky", dangKyNhanTin);
dangKyNhanTinRouter.post("/huy-dang-ky", huyDangKyNhanTin);
dangKyNhanTinRouter.get("/kiem-tra", kiemTraDangKy);

// ============ ADMIN ROUTES (cần xác thực admin) ============
dangKyNhanTinRouter.get("/all", authenticateAdmin, getAllDangKy);

export default dangKyNhanTinRouter;
