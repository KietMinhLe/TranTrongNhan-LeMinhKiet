import express from 'express';
import {
    getYeuThichByKhachHangId,
    checkYeuThich,
    addYeuThich,
    removeYeuThich,
    removeAllYeuThich
} from '../controllers/yeuThich.controller.js';

const yeuThichRouter = express.Router();

yeuThichRouter.get("/khachhang/:khach_hang_id", getYeuThichByKhachHangId);
yeuThichRouter.get("/check/:khach_hang_id/:sach_id", checkYeuThich);
yeuThichRouter.post("/", addYeuThich);
yeuThichRouter.delete("/", removeYeuThich);
yeuThichRouter.delete("/khachhang/:khach_hang_id/all", removeAllYeuThich);

export default yeuThichRouter;

