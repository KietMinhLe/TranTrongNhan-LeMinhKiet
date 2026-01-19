import prisma from "../config/db.js"; // Import Prisma Client để thao tác với database
import { sendOrderConfirmationEmail, sendOrderStatusUpdateEmail, sendNewOrderNotificationToAdmin } from "../services/email.service.js";

// Lấy tất cả đơn hàng trong hệ thống
export const getAllDonHang = async (req, res) => {
    try {
        // Query lấy tất cả đơn hàng kèm thông tin liên quan
        const data = await prisma.donhang.findMany({
            include: {
                khachhang: true,              // Thông tin khách hàng
                phuongthucthanhtoan: true,     // Phương thức thanh toán
                phuongthucvanchuyen: true,     // Phương thức vận chuyển
                voucher: true,                 // Voucher (nếu có)
                chitietdonhang: {              // Chi tiết đơn hàng (danh sách sách)
                    include: {
                        sach: true             // Thông tin sách trong đơn hàng
                    }
                },
                danhgia: true                  // Đánh giá (nếu có)
            },
            orderBy: {
                ngay_dat_hang: 'desc'          // Sắp xếp theo ngày đặt hàng giảm dần (mới nhất trước)
            }
        });

        // Kiểm tra xem có dữ liệu không
        if (!data.length) {
            return res.status(404).json({
                message: "Không có đơn hàng nào trong hệ thống",
                success: false,
                data: []
            });
        }

        // Trả về danh sách đơn hàng thành công
        return res.status(200).json({
            message: "Lấy tất cả đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        // Xử lý lỗi server
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Lấy thông tin chi tiết đơn hàng theo ID
export const getDonHangById = async (req, res) => {
    try {
        const { id } = req.params; // Lấy ID đơn hàng từ URL params

        // Kiểm tra ID có được cung cấp không và phải là số
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false,
                data: null
            });
        }

        // Query lấy đơn hàng theo ID kèm tất cả thông tin liên quan
        const data = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) }, // Chuyển ID sang số nguyên
            include: {
                khachhang: true,              // Thông tin khách hàng
                phuongthucthanhtoan: true,     // Phương thức thanh toán
                phuongthucvanchuyen: true,     // Phương thức vận chuyển
                voucher: true,                 // Voucher (nếu có)
                chitietdonhang: {              // Chi tiết đơn hàng (danh sách sách)
                    include: {
                        sach: true             // Thông tin sách trong đơn hàng
                    }
                },
                danhgia: true                  // Đánh giá (nếu có)
            }
        });

        // Kiểm tra xem đơn hàng có tồn tại không
        if (!data) {
            return res.status(404).json({
                message: "Đơn hàng không tồn tại",
                success: false,
                data: null
            });
        }

        // Trả về thông tin đơn hàng thành công
        return res.status(200).json({
            message: "Lấy đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        // Xử lý lỗi server
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Tạo đơn hàng mới
export const createDonHang = async (req, res) => {
    try {
        // Lấy tất cả dữ liệu từ request body
        const {
            khach_hang_id,              // ID khách hàng từ body (có thể null nếu mua không cần đăng nhập)
            ten_nguoi_nhan,             // Tên người nhận (bắt buộc)
            email_nguoi_nhan,            // Email người nhận (bắt buộc)
            sdt_nguoi_nhan,              // Số điện thoại người nhận (bắt buộc)
            dia_chi_giao_hang,           // Địa chỉ giao hàng (bắt buộc)
            phuong_thuc_thanh_toan_id,   // ID phương thức thanh toán (bắt buộc)
            phuong_thuc_van_chuyen_id,   // ID phương thức vận chuyển (bắt buộc)
            voucher_id,                  // ID voucher (tùy chọn)
            tam_tinh,                    // Tạm tính (có thể tính tự động)
            phi_van_chuyen,              // Phí vận chuyển (có thể lấy từ phương thức vận chuyển)
            giam_gia_voucher,           // Giảm giá từ voucher (tùy chọn)
            tong_tien,                  // Tổng tiền (có thể tính tự động)
            chi_tiet_don_hang           // Chi tiết đơn hàng - mảng các sách (bắt buộc)
        } = req.body;

        // QUAN TRỌNG: Ưu tiên lấy khach_hang_id từ req.user.id (khi đã đăng nhập)
        // Hỗ trợ cả Google/Facebook login và login thường
        // Nếu req.user có (đã đăng nhập), dùng req.user.id
        // Nếu không có req.user, dùng khach_hang_id từ body (có thể null nếu mua không cần đăng nhập)
        const finalKhachHangId = req.user?.id || khach_hang_id;
        
        // Debug log để kiểm tra (luôn hiển thị để debug)
        console.log('=== CREATE DON HANG DEBUG ===');
        console.log('req.user:', req.user ? JSON.stringify(req.user, null, 2) : 'null/undefined');
        console.log('khach_hang_id from body:', khach_hang_id);
        console.log('req.user?.id:', req.user?.id);
        console.log('req.user?.email:', req.user?.email);
        console.log('finalKhachHangId:', finalKhachHangId);
        console.log('email_nguoi_nhan:', email_nguoi_nhan);
        console.log('============================');

        // Kiểm tra dữ liệu bắt buộc (thông tin người nhận và phương thức)
        if (!ten_nguoi_nhan || !email_nguoi_nhan || !sdt_nguoi_nhan || !dia_chi_giao_hang || !phuong_thuc_thanh_toan_id || !phuong_thuc_van_chuyen_id) {
            return res.status(400).json({
                message: "Thiếu thông tin bắt buộc",
                success: false,
                data: null
            });
        }

        // Validate và trim email
        const emailTrimmed = email_nguoi_nhan.trim();
        if (!emailTrimmed || emailTrimmed === '') {
            return res.status(400).json({
                message: "Email người nhận không được để trống",
                success: false,
                data: null
            });
        }

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(emailTrimmed)) {
            return res.status(400).json({
                message: "Email người nhận không hợp lệ",
                success: false,
                data: null
            });
        }

        // Validate và trim số điện thoại
        const phoneTrimmed = sdt_nguoi_nhan.trim();
        if (!phoneTrimmed || phoneTrimmed === '') {
            return res.status(400).json({
                message: "Số điện thoại người nhận không được để trống",
                success: false,
                data: null
            });
        }

        // Kiểm tra định dạng số điện thoại Việt Nam
        // Regex: Bắt đầu bằng 0, tiếp theo là 3, 5, 7, 8, hoặc 9, và 8 chữ số tiếp theo
        // Hoặc bắt đầu bằng 84, tiếp theo là 3, 5, 7, 8, hoặc 9, và 9 chữ số tiếp theo
        const phoneRegex = /^(0[3|5|7|8|9][0-9]{8}|84[3|5|7|8|9][0-9]{9})$/;
        if (!phoneRegex.test(phoneTrimmed)) {
            return res.status(400).json({
                message: "Số điện thoại người nhận không hợp lệ. Phải bắt đầu bằng 0 (10 số) hoặc 84 (11 số)",
                success: false,
                data: null
            });
        }

        // Validate và trim địa chỉ giao hàng
        const addressTrimmed = dia_chi_giao_hang.trim();
        if (!addressTrimmed || addressTrimmed === '') {
            return res.status(400).json({
                message: "Địa chỉ giao hàng không được để trống",
                success: false,
                data: null
            });
        }

        // Kiểm tra định dạng địa chỉ giao hàng (không cho phép ký tự đặc biệt)
        // Chỉ cho phép: chữ, số, khoảng trắng, dấu tiếng Việt, dấu phẩy, dấu chấm, dấu gạch ngang, dấu gạch chéo
        const addressRegex = /^[a-zA-Z0-9\sÀ-ỹ,.\-\/]+$/;
        if (!addressRegex.test(addressTrimmed)) {
            return res.status(400).json({
                message: "Địa chỉ giao hàng không hợp lệ. Không được chứa ký tự đặc biệt",
                success: false,
                data: null
            });
        }

        // Kiểm tra chi tiết đơn hàng (phải là mảng và không rỗng)
        if (!chi_tiet_don_hang || !Array.isArray(chi_tiet_don_hang) || chi_tiet_don_hang.length === 0) {
            return res.status(400).json({
                message: "Chi tiết đơn hàng không được để trống",
                success: false,
                data: null
            });
        }

        // Kiểm tra khách hàng có tồn tại không (nếu có finalKhachHangId)
        if (finalKhachHangId) {
            const khachHangIdInt = parseInt(finalKhachHangId);
            if (isNaN(khachHangIdInt) || khachHangIdInt <= 0) {
                return res.status(400).json({
                    message: "ID khách hàng không hợp lệ",
                    success: false,
                    data: null
                });
            }
            const khachHang = await prisma.khachhang.findUnique({
                where: { khach_hang_id: khachHangIdInt }
            });
            if (!khachHang) {
                return res.status(404).json({
                    message: "Khách hàng không tồn tại",
                    success: false,
                    data: null
                });
            }
        }

        // Kiểm tra phương thức thanh toán có tồn tại không
        const phuongThucThanhToan = await prisma.phuongthucthanhtoan.findUnique({
            where: { phuong_thuc_thanh_toan_id: parseInt(phuong_thuc_thanh_toan_id) }
        });
        if (!phuongThucThanhToan) {
            return res.status(404).json({
                message: "Phương thức thanh toán không tồn tại",
                success: false,
                data: null
            });
        }

        // Kiểm tra phương thức vận chuyển có tồn tại không
        const phuongThucVanChuyen = await prisma.phuongthucvanchuyen.findUnique({
            where: { phuong_thuc_van_chuyen_id: parseInt(phuong_thuc_van_chuyen_id) }
        });
        if (!phuongThucVanChuyen) {
            return res.status(404).json({
                message: "Phương thức vận chuyển không tồn tại",
                success: false,
                data: null
            });
        }

        // Kiểm tra voucher có tồn tại không (nếu có voucher_id)
        if (voucher_id) {
            const voucher = await prisma.voucher.findUnique({
                where: { voucher_id: parseInt(voucher_id) }
            });
            if (!voucher) {
                return res.status(404).json({
                    message: "Voucher không tồn tại",
                    success: false,
                    data: null
                });
            }

            // Kiểm tra voucher có đang hoạt động không
            const now = new Date();

            // Kiểm tra trạng thái voucher
            if (!voucher.trang_thai) {
                return res.status(400).json({
                    message: "Voucher đã bị vô hiệu hóa",
                    success: false,
                    data: null
                });
            }

            // Kiểm tra ngày bắt đầu (nếu có)
            if (voucher.ngay_bat_dau) {
                const ngayBatDau = new Date(voucher.ngay_bat_dau);
                if (now < ngayBatDau) {
                    return res.status(400).json({
                        message: "Voucher chưa đến thời gian sử dụng",
                        success: false,
                        data: null
                    });
                }
            }

            // Kiểm tra ngày hết hạn (nếu có) - QUAN TRỌNG: kiểm tra ngày giờ phút hiện tại
            if (voucher.ngay_het_han) {
                const ngayHetHan = new Date(voucher.ngay_het_han);
                // So sánh chính xác đến giờ phút giây
                if (now > ngayHetHan) {
                    return res.status(400).json({
                        message: "Voucher đã hết hạn",
                        success: false,
                        data: null
                    });
                }
            }

            // Kiểm tra số lượng còn lại (nếu có giới hạn)
            if (voucher.so_luong_toi_da !== null) {
                const soLuongDaDung = voucher.so_luong_da_dung || 0;
                if (soLuongDaDung >= voucher.so_luong_toi_da) {
                    return res.status(400).json({
                        message: "Voucher đã hết số lượng sử dụng",
                        success: false,
                        data: null
                    });
                }
            }

            // Kiểm tra đơn hàng tối thiểu (nếu có)
            if (voucher.don_hang_toi_thieu && voucher.don_hang_toi_thieu > 0) {
                const tamTinhValue = parseFloat(tam_tinh) || 0;
                if (tamTinhValue < voucher.don_hang_toi_thieu) {
                    return res.status(400).json({
                        message: `Đơn hàng phải có giá trị tối thiểu ${voucher.don_hang_toi_thieu.toLocaleString('vi-VN')}₫ để sử dụng voucher này`,
                        success: false,
                        data: null
                    });
                }
            }
        }

        // Kiểm tra và validate từng sách trong chi tiết đơn hàng
        for (const item of chi_tiet_don_hang) {
            // Kiểm tra các trường bắt buộc của mỗi sách
            if (!item.sach_id || !item.so_luong || !item.gia_luc_mua) {
                return res.status(400).json({
                    message: "Chi tiết đơn hàng thiếu thông tin (sach_id, so_luong, gia_luc_mua)",
                    success: false,
                    data: null
                });
            }

            // Kiểm tra sách có tồn tại không
            const sach = await prisma.sach.findUnique({
                where: { sach_id: parseInt(item.sach_id) }
            });
            if (!sach) {
                return res.status(404).json({
                    message: `Sách với ID ${item.sach_id} không tồn tại`,
                    success: false,
                    data: null
                });
            }

            // so_luong đã là số lượng còn lại thực tế (đã được trừ khi có đơn hàng)
            // Kiểm tra số lượng tồn kho có đủ không
            const soLuongConLai = sach.so_luong ?? 0;
            if (soLuongConLai < parseInt(item.so_luong)) {
                return res.status(400).json({
                    message: `Sách "${sach.ten_sach}" không đủ số lượng. Hiện tại còn ${soLuongConLai} cuốn`,
                    success: false,
                    data: null
                });
            }
        }

        // Tính toán các giá trị nếu chưa được cung cấp
        // Tạm tính = tổng giá các sách trong đơn hàng
        let tamTinhValue = parseFloat(tam_tinh) || 0;
        if (tamTinhValue === 0) {
            // Tính từ chi tiết đơn hàng (giá lúc mua * số lượng)
            tamTinhValue = chi_tiet_don_hang.reduce((sum, item) => {
                return sum + (parseFloat(item.gia_luc_mua) * parseInt(item.so_luong));
            }, 0);
        }

        // Phí vận chuyển (chỉ lấy từ request, không dùng phi_co_ban cứng nữa)
        // Nếu có phi_van_chuyen từ request thì dùng, không có thì = 0
        let phiVanChuyenValue = phi_van_chuyen !== null && phi_van_chuyen !== undefined
            ? parseFloat(phi_van_chuyen)
            : 0;

        // Giảm giá từ voucher (mặc định 0 nếu không có)
        let giamGiaVoucherValue = parseFloat(giam_gia_voucher) || 0;

        // Tính khuyến mãi chuyển khoản (chỉ áp dụng cho VNPay và SePay)
        // LƯU Ý: KHÔNG áp dụng cho "thanh toán khi nhận hàng" (COD)
        let giamGiaChuyenKhoanValue = 0;
        const tenPhuongThucThanhToan = phuongThucThanhToan.ten_phuong_thuc?.toLowerCase() || "";

        // Kiểm tra phương thức thanh toán
        const isVnpay = tenPhuongThucThanhToan.includes('vnpay') ||
            tenPhuongThucThanhToan.includes('vn pay') ||
            tenPhuongThucThanhToan.includes('vietnam pay');
        const isSepay = tenPhuongThucThanhToan.includes('sepay') ||
            tenPhuongThucThanhToan.includes('se pay') ||
            tenPhuongThucThanhToan.includes('smart epay');
        const isCOD = tenPhuongThucThanhToan.includes('khi nhận hàng') ||
            tenPhuongThucThanhToan.includes('khi nhan hang') ||
            tenPhuongThucThanhToan.includes('cod') ||
            tenPhuongThucThanhToan.includes('cash on delivery') ||
            tenPhuongThucThanhToan.includes('thanh toán khi nhận') ||
            tenPhuongThucThanhToan.includes('thanh toan khi nhan');

        // Áp dụng khuyến mãi CHỈ cho VNPay và SePay (KHÔNG áp dụng cho COD)
        const isChuyenKhoan = (isVnpay || isSepay) && !isCOD;

        if (isChuyenKhoan) {
            // Cấu hình khuyến mãi chuyển khoản (có thể thay đổi)
            const KHUYEN_MAI_CHUYEN_KHOAN_PHAN_TRAM = 5; // Giảm 5% cho chuyển khoản
            const KHUYEN_MAI_CHUYEN_KHOAN_TIEN_CO_DINH = 0; // Hoặc giảm số tiền cố định (VNĐ)

            // Tính khuyến mãi theo phần trăm hoặc số tiền cố định
            if (KHUYEN_MAI_CHUYEN_KHOAN_TIEN_CO_DINH > 0) {
                // Nếu có cấu hình số tiền cố định, ưu tiên dùng số tiền cố định
                giamGiaChuyenKhoanValue = KHUYEN_MAI_CHUYEN_KHOAN_TIEN_CO_DINH;
            } else if (KHUYEN_MAI_CHUYEN_KHOAN_PHAN_TRAM > 0) {
                // Tính theo phần trăm của tạm tính
                giamGiaChuyenKhoanValue = (tamTinhValue * KHUYEN_MAI_CHUYEN_KHOAN_PHAN_TRAM) / 100;
            }

            // Làm tròn đến 2 chữ số thập phân
            giamGiaChuyenKhoanValue = Math.round(giamGiaChuyenKhoanValue * 100) / 100;
        }

        // Tổng tiền = tạm tính + phí vận chuyển - giảm giá voucher - giảm giá chuyển khoản
        let tongTienValue = parseFloat(tong_tien) || 0;
        if (tongTienValue === 0) {
            tongTienValue = tamTinhValue + phiVanChuyenValue - giamGiaVoucherValue - giamGiaChuyenKhoanValue;
            // Đảm bảo tổng tiền không âm
            tongTienValue = Math.max(0, tongTienValue);
        }

        // Tạo mã đơn hàng duy nhất (DH + timestamp + random string)
        const maDonHang = `DH${Date.now()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

        // Xác định trạng thái đơn hàng ban đầu
        // QUAN TRỌNG: Kiểm tra VNPay/SePay TRƯỚC vì isChuyenKhoan bao gồm cả VNPay/SePay
        // Logic: VNPay/SePay → "Chờ thanh toán", Chuyển khoản khác → "Đã xác nhận", ngược lại → "Chờ xác nhận"
        let trangThaiBanDau = "Chờ xác nhận";
        if (isVnpay || isSepay) {
            // VNPay và SePay phải chờ thanh toán trước
            trangThaiBanDau = "Chờ thanh toán";
        } else if (isChuyenKhoan) {
            // Chuyển khoản khác (không phải VNPay/SePay) thì xác nhận ngay
            trangThaiBanDau = "Đã xác nhận";
        }

        // Tạo đơn hàng mới trong database
        const donHang = await prisma.donhang.create({
            data: {
                ma_don_hang: maDonHang,
                ten_nguoi_nhan: ten_nguoi_nhan,
                email_nguoi_nhan: emailTrimmed, // Sử dụng email đã được validate và trim
                sdt_nguoi_nhan: phoneTrimmed,
                dia_chi_giao_hang: addressTrimmed,
                tam_tinh: tamTinhValue,
                phi_van_chuyen: phiVanChuyenValue,
                giam_gia_voucher: giamGiaVoucherValue,
                giam_gia_chuyen_khoan: giamGiaChuyenKhoanValue,
                tong_tien: tongTienValue,
                trang_thai: trangThaiBanDau,
                khach_hang_id: finalKhachHangId ? parseInt(finalKhachHangId) : null,
                phuong_thuc_thanh_toan_id: parseInt(phuong_thuc_thanh_toan_id),
                phuong_thuc_van_chuyen_id: parseInt(phuong_thuc_van_chuyen_id),
                voucher_id: voucher_id ? parseInt(voucher_id) : null,
                ngay_dat_hang: new Date(),
                ngay_cap_nhat: new Date()
            }
        });

        // Tạo chi tiết đơn hàng (tạo nhiều record cùng lúc bằng Promise.all)
        const chiTietDonHangData = await Promise.all(
            chi_tiet_don_hang.map(item =>
                prisma.chitietdonhang.create({
                    data: {
                        don_hang_id: donHang.don_hang_id,        // ID đơn hàng vừa tạo
                        sach_id: parseInt(item.sach_id),          // ID sách
                        so_luong: parseInt(item.so_luong),      // Số lượng mua
                        gia_luc_mua: parseFloat(item.gia_luc_mua) // Giá lúc mua (lưu để không bị thay đổi)
                    }
                })
            )
        );

        // CHỈ trừ số lượng sách trong kho nếu đơn hàng có trạng thái "Đã xác nhận" (chuyển khoản)
        // Với VNPay/SePay, sẽ trừ số lượng khi thanh toán thành công (trạng thái chuyển sang "Đã xác nhận")
        if (trangThaiBanDau === "Đã xác nhận") {
            await Promise.all(
                chi_tiet_don_hang.map(async (item) => {
                    const sachId = parseInt(item.sach_id);
                    const soLuongMua = parseInt(item.so_luong);

                    // Lấy số lượng hiện tại của sách
                    const sach = await prisma.sach.findUnique({
                        where: { sach_id: sachId },
                        select: { so_luong: true }
                    });

                    if (sach) {
                        // Tính số lượng mới (số lượng cũ - số lượng đã mua)
                        const soLuongMoi = Math.max(0, sach.so_luong - soLuongMua);

                        // Cập nhật số lượng sách trong kho
                        await prisma.sach.update({
                            where: { sach_id: sachId },
                            data: { so_luong: soLuongMoi }
                        });
                    }
                })
            );
        }

        // Lấy lại đơn hàng với đầy đủ thông tin (bao gồm chi tiết vừa tạo)
        const data = await prisma.donhang.findUnique({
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

        // Gửi email xác nhận đơn hàng cho khách hàng
        if (data.email_nguoi_nhan) {
            try {
                await sendOrderConfirmationEmail(data);
            } catch (emailError) {
                console.error(`Lỗi gửi email xác nhận đơn hàng #${data.ma_don_hang}:`, emailError);
            }
        }

        // Gửi email thông báo đơn hàng mới cho admin
        try {
            await sendNewOrderNotificationToAdmin(data);
        } catch (adminEmailError) {
            console.error(`Lỗi gửi email thông báo đơn hàng mới #${data.ma_don_hang} cho admin:`, adminEmailError);
        }

        return res.status(201).json({
            message: "Tạo đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Cập nhật đơn hàng
export const updateDonHang = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            ten_nguoi_nhan,
            email_nguoi_nhan,
            sdt_nguoi_nhan,
            dia_chi_giao_hang,
            phuong_thuc_thanh_toan_id,
            phuong_thuc_van_chuyen_id,
            voucher_id,
            tam_tinh,
            phi_van_chuyen,
            giam_gia_voucher,
            tong_tien,
            trang_thai
        } = req.body;

        //Kiểm tra ID có được cung cấp không và phải là số
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false,
                data: null
            });
        }

        //Kiểm tra đơn hàng có tồn tại không
        const donHang = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) }
        });
        if (!donHang) {
            return res.status(404).json({
                message: "Đơn hàng không tồn tại",
                success: false,
                data: null
            });
        }

        // Lưu trạng thái cũ để so sánh
        const oldStatus = donHang.trang_thai;

        // Chuẩn bị data để update
        const updateData = {
            ngay_cap_nhat: new Date()
        };

        if (ten_nguoi_nhan) updateData.ten_nguoi_nhan = ten_nguoi_nhan;
        if (email_nguoi_nhan !== undefined) {
            if (email_nguoi_nhan && email_nguoi_nhan.trim()) {
                const emailTrimmed = email_nguoi_nhan.trim();
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(emailTrimmed)) {
                    return res.status(400).json({
                        message: "Email người nhận không hợp lệ",
                        success: false,
                        data: null
                    });
                }
                updateData.email_nguoi_nhan = emailTrimmed;
            } else {
                updateData.email_nguoi_nhan = null;
            }
        }
        if (sdt_nguoi_nhan !== undefined) {
            const phoneTrimmed = sdt_nguoi_nhan.trim();
            if (phoneTrimmed) {
                // Regex: Bắt đầu bằng 0, tiếp theo là 3, 5, 7, 8, hoặc 9, và 8 chữ số tiếp theo
                // Hoặc bắt đầu bằng 84, tiếp theo là 3, 5, 7, 8, hoặc 9, và 9 chữ số tiếp theo
                const phoneRegex = /^(0[3|5|7|8|9][0-9]{8}|84[3|5|7|8|9][0-9]{9})$/;
                if (!phoneRegex.test(phoneTrimmed)) {
                    return res.status(400).json({
                        message: "Số điện thoại người nhận không hợp lệ. Phải bắt đầu bằng 0 (10 số) hoặc 84 (11 số)",
                        success: false,
                        data: null
                    });
                }
            }
            updateData.sdt_nguoi_nhan = phoneTrimmed || null;
        }
        if (dia_chi_giao_hang !== undefined) {
            const addressTrimmed = dia_chi_giao_hang.trim();
            if (addressTrimmed) {
                // Kiểm tra định dạng địa chỉ giao hàng (không cho phép ký tự đặc biệt)
                // Chỉ cho phép: chữ, số, khoảng trắng, dấu tiếng Việt, dấu phẩy, dấu chấm, dấu gạch ngang, dấu gạch chéo
                const addressRegex = /^[a-zA-Z0-9\sÀ-ỹ,.\-\/]+$/;
                if (!addressRegex.test(addressTrimmed)) {
                    return res.status(400).json({
                        message: "Địa chỉ giao hàng không hợp lệ. Không được chứa ký tự đặc biệt",
                        success: false,
                        data: null
                    });
                }
            }
            updateData.dia_chi_giao_hang = addressTrimmed || null;
        }
        if (tam_tinh !== undefined) updateData.tam_tinh = parseFloat(tam_tinh);
        if (phi_van_chuyen !== undefined) updateData.phi_van_chuyen = parseFloat(phi_van_chuyen);
        if (giam_gia_voucher !== undefined) updateData.giam_gia_voucher = parseFloat(giam_gia_voucher);
        if (tong_tien !== undefined) updateData.tong_tien = parseFloat(tong_tien);
        if (trang_thai) updateData.trang_thai = trang_thai;

        //Kiểm tra phương thức thanh toán có tồn tại không (nếu có update)
        if (phuong_thuc_thanh_toan_id) {
            const phuongThucThanhToan = await prisma.phuongthucthanhtoan.findUnique({
                where: { phuong_thuc_thanh_toan_id: parseInt(phuong_thuc_thanh_toan_id) }
            });
            if (!phuongThucThanhToan) {
                return res.status(404).json({
                    message: "Phương thức thanh toán không tồn tại",
                    success: false,
                    data: null
                });
            }
            updateData.phuong_thuc_thanh_toan_id = parseInt(phuong_thuc_thanh_toan_id);
        }

        //Kiểm tra phương thức vận chuyển có tồn tại không (nếu có update)
        if (phuong_thuc_van_chuyen_id) {
            const phuongThucVanChuyen = await prisma.phuongthucvanchuyen.findUnique({
                where: { phuong_thuc_van_chuyen_id: parseInt(phuong_thuc_van_chuyen_id) }
            });
            if (!phuongThucVanChuyen) {
                return res.status(404).json({
                    message: "Phương thức vận chuyển không tồn tại",
                    success: false,
                    data: null
                });
            }
            updateData.phuong_thuc_van_chuyen_id = parseInt(phuong_thuc_van_chuyen_id);
        }

        //Kiểm tra voucher có tồn tại không (nếu có update)
        if (voucher_id !== undefined) {
            if (voucher_id) {
                const voucher = await prisma.voucher.findUnique({
                    where: { voucher_id: parseInt(voucher_id) }
                });
                if (!voucher) {
                    return res.status(404).json({
                        message: "Voucher không tồn tại",
                        success: false,
                        data: null
                    });
                }
                updateData.voucher_id = parseInt(voucher_id);
            } else {
                updateData.voucher_id = null;
            }
        }

        // Lấy chi tiết đơn hàng cũ trước khi cập nhật (để xử lý số lượng nếu cần)
        const oldOrderWithDetails = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) },
            include: { chitietdonhang: true }
        });

        // Xử lý số lượng tồn kho khi thay đổi trạng thái (TRƯỚC KHI update)
        if (trang_thai && trang_thai !== oldStatus && oldOrderWithDetails && oldOrderWithDetails.chitietdonhang) {
            try {
                // Nếu chuyển TỪ "Đã xác nhận" sang trạng thái khác (trừ "Đã hủy" vì đã xử lý riêng), hoàn lại số lượng
                if (oldStatus === 'Đã xác nhận' && trang_thai !== 'Đã xác nhận' && trang_thai !== 'Đã hủy') {
                    await Promise.all(
                        oldOrderWithDetails.chitietdonhang.map(async (item) => {
                            const sach = await prisma.sach.findUnique({
                                where: { sach_id: item.sach_id },
                                select: { so_luong: true }
                            });

                            if (sach) {
                                // Hoàn lại số lượng (cộng lại số lượng đã trừ)
                                const soLuongMoi = (sach.so_luong ?? 0) + item.so_luong;
                                await prisma.sach.update({
                                    where: { sach_id: item.sach_id },
                                    data: { so_luong: soLuongMoi }
                                });
                            }
                        })
                    );
                }
            } catch (inventoryError) {
                console.error('Error updating inventory when order status changed:', inventoryError);
                // Không throw error để không ảnh hưởng đến quá trình cập nhật đơn hàng
            }
        }

        //Cập nhật đơn hàng
        const data = await prisma.donhang.update({
            where: { don_hang_id: parseInt(id) },
            data: updateData,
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

        // Trừ số lượng tồn kho nếu trạng thái chuyển sang "Đã xác nhận" (từ trạng thái khác)
        if (trang_thai && trang_thai === 'Đã xác nhận' && oldStatus !== 'Đã xác nhận') {
            try {
                if (data.chitietdonhang && data.chitietdonhang.length > 0) {
                    await Promise.all(
                        data.chitietdonhang.map(async (item) => {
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
                            }
                        })
                    );
                }
            } catch (inventoryError) {
                console.error('Error updating inventory when order status changed to "Đã xác nhận":', inventoryError);
                // Không throw error để không ảnh hưởng đến quá trình cập nhật đơn hàng
            }
        }

        // Gửi email nếu trạng thái thay đổi
        if (trang_thai && trang_thai !== oldStatus && data.email_nguoi_nhan) {
            try {
                console.log(`📧 Đang gửi email cập nhật trạng thái đơn hàng #${data.ma_don_hang} từ "${oldStatus}" sang "${trang_thai}" đến ${data.email_nguoi_nhan}`);
                const emailSent = await sendOrderStatusUpdateEmail(data, oldStatus);
                if (emailSent) {
                    console.log(`✅ Email cập nhật trạng thái đơn hàng #${data.ma_don_hang} đã được gửi thành công`);
                } else {
                    console.warn(`⚠️ Email cập nhật trạng thái đơn hàng #${data.ma_don_hang} không được gửi (service trả về false)`);
                }
            } catch (emailError) {
                // Log lỗi chi tiết nhưng không ảnh hưởng đến việc cập nhật đơn hàng
                console.error(`❌ Lỗi gửi email cập nhật trạng thái đơn hàng #${data.ma_don_hang}:`, emailError.message || emailError);
                console.error('Chi tiết lỗi:', emailError);
            }
        }

        return res.status(200).json({
            message: "Cập nhật đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Xóa đơn hàng
export const deleteDonHang = async (req, res) => {
    try {
        const { id } = req.params;

        //Kiểm tra ID có được cung cấp không và phải là số
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false,
                data: null
            });
        }

        //Kiểm tra đơn hàng có tồn tại không
        const donHang = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) },
            include: {
                phuongthucthanhtoan: true
            }
        });
        if (!donHang) {
            return res.status(404).json({
                message: "Đơn hàng không tồn tại",
                success: false,
                data: null
            });
        }

        // CHỈ CHO PHÉP XÓA nếu đơn hàng vẫn ở trạng thái "Chờ thanh toán" (chưa thanh toán)
        // Không cho phép xóa nếu đã xác nhận hoặc đang trong quá trình xử lý
        if (donHang.trang_thai !== 'Chờ thanh toán') {
            return res.status(400).json({
                message: `Không thể xóa đơn hàng ở trạng thái "${donHang.trang_thai}". Chỉ có thể xóa đơn hàng chưa thanh toán (trạng thái: "Chờ thanh toán").`,
                success: false,
                data: null
            });
        }

        //Xóa đơn hàng
        const data = await prisma.donhang.delete({
            where: { don_hang_id: parseInt(id) }
        });

        return res.status(200).json({
            message: "Xóa đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Hủy đơn hàng 
export const cancelDonHang = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id; // Lấy ID user từ middleware authenticateUser

        // Kiểm tra ID có được cung cấp không và phải là số
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false,
                data: null
            });
        }

        // Kiểm tra user đã đăng nhập chưa
        if (!userId) {
            return res.status(401).json({
                message: "Bạn cần đăng nhập để hủy đơn hàng",
                success: false,
                data: null
            });
        }

        // Kiểm tra đơn hàng có tồn tại không
        const donHang = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) },
            include: {
                khachhang: true,
                phuongthucthanhtoan: true // Lấy thông tin phương thức thanh toán
            }
        });

        if (!donHang) {
            return res.status(404).json({
                message: "Đơn hàng không tồn tại",
                success: false,
                data: null
            });
        }

        // Kiểm tra user có phải chủ sở hữu đơn hàng không
        if (donHang.khach_hang_id !== parseInt(userId)) {
            return res.status(403).json({
                message: "Bạn không có quyền hủy đơn hàng này",
                success: false,
                data: null
            });
        }

        // KIỂM TRA PHƯƠNG THỨC THANH TOÁN - SET CỨNG: KHÔNG CHO PHÉP HỦY đơn hàng chuyển khoản
        // Kiểm tra này phải được thực hiện TRƯỚC tất cả các kiểm tra khác (trừ kiểm tra quyền)
        if (!donHang.phuongthucthanhtoan) {
            return res.status(400).json({
                message: "Không thể hủy đơn hàng: thiếu thông tin phương thức thanh toán",
                success: false,
                data: null
            });
        }

        const tenPhuongThucThanhToan = (donHang.phuongthucthanhtoan?.ten_phuong_thuc || '').toLowerCase().trim();
        const phuongThucThanhToanId = donHang.phuong_thuc_thanh_toan_id;

        // SET CỨNG: Kiểm tra nếu là chuyển khoản - TUYỆT ĐỐI KHÔNG CHO PHÉP HỦY bất kể trạng thái
        const isChuyenKhoan =
            tenPhuongThucThanhToan.includes('chuyển khoản') ||
            tenPhuongThucThanhToan.includes('chuyen khoan') ||
            tenPhuongThucThanhToan.includes('bank') ||
            tenPhuongThucThanhToan.includes('chuyển khoản ngân hàng') ||
            tenPhuongThucThanhToan.includes('chuyen khoan ngan hang') ||
            tenPhuongThucThanhToan.includes('ngân hàng') ||
            tenPhuongThucThanhToan.includes('ngan hang');

        if (isChuyenKhoan) {
            return res.status(400).json({
                message: "Không thể hủy đơn hàng thanh toán bằng chuyển khoản. Đơn hàng chuyển khoản không được phép hủy. Vui lòng liên hệ admin để được hỗ trợ.",
                success: false,
                data: null
            });
        }

        // Kiểm tra nếu là VNPay/SePay - CHỈ CHẶN HỦY nếu đã thanh toán thành công (trạng thái "Đã xác nhận")
        // Cho phép hủy nếu trạng thái vẫn là "Chờ thanh toán" (chưa thanh toán)
        const isVnpay =
            tenPhuongThucThanhToan.includes('vnpay') ||
            tenPhuongThucThanhToan.includes('vn pay') ||
            tenPhuongThucThanhToan.includes('vietnam pay');

        const isSepay =
            tenPhuongThucThanhToan.includes('sepay') ||
            tenPhuongThucThanhToan.includes('se pay') ||
            tenPhuongThucThanhToan.includes('smart epay');

        // Nếu là VNPay/SePay VÀ đã xác nhận (đã thanh toán), thì không cho hủy
        if ((isVnpay || isSepay) && donHang.trang_thai === 'Đã xác nhận') {
            const paymentMethod = isVnpay ? 'VNPay' : 'SePay';
            return res.status(400).json({
                message: `Không thể hủy đơn hàng đã thanh toán thành công bằng ${paymentMethod}. Vui lòng liên hệ admin để được hỗ trợ.`,
                success: false,
                data: null
            });
        }

        // Kiểm tra trạng thái đơn hàng - chỉ cho phép hủy khi đơn hàng chưa được giao và chưa vận chuyển
        const allowedStatuses = ["Chờ xác nhận", "Chờ thanh toán", "Đã xác nhận"];
        const blockedStatuses = ["Đang giao hàng", "Đang vận chuyển"];

        // Kiểm tra nếu đơn hàng đang trong quá trình vận chuyển
        if (blockedStatuses.includes(donHang.trang_thai)) {
            return res.status(400).json({
                message: `Không thể hủy đơn hàng khi đang trong quá trình vận chuyển. Trạng thái hiện tại: "${donHang.trang_thai}"`,
                success: false,
                data: null
            });
        }

        // Kiểm tra nếu trạng thái không nằm trong danh sách được phép hủy
        if (!allowedStatuses.includes(donHang.trang_thai)) {
            return res.status(400).json({
                message: `Không thể hủy đơn hàng ở trạng thái "${donHang.trang_thai}". Chỉ có thể hủy khi đơn hàng ở trạng thái: ${allowedStatuses.join(", ")}`,
                success: false,
                data: null
            });
        }

        // Lấy chi tiết đơn hàng để hoàn lại số lượng nếu đơn hàng đã được xác nhận
        const donHangWithDetails = await prisma.donhang.findUnique({
            where: { don_hang_id: parseInt(id) },
            include: {
                chitietdonhang: true
            }
        });

        // Nếu đơn hàng đã ở trạng thái "Đã xác nhận", hoàn lại số lượng sách vào kho
        if (donHang.trang_thai === 'Đã xác nhận' && donHangWithDetails && donHangWithDetails.chitietdonhang) {
            try {
                await Promise.all(
                    donHangWithDetails.chitietdonhang.map(async (item) => {
                        const sach = await prisma.sach.findUnique({
                            where: { sach_id: item.sach_id },
                            select: { so_luong: true }
                        });

                        if (sach) {
                            // Hoàn lại số lượng (cộng lại số lượng đã trừ)
                            const soLuongMoi = (sach.so_luong ?? 0) + item.so_luong;
                            await prisma.sach.update({
                                where: { sach_id: item.sach_id },
                                data: { so_luong: soLuongMoi }
                            });
                        }
                    })
                );
            } catch (inventoryError) {
                console.error('Error returning inventory when canceling order:', inventoryError);
                // Log lỗi nhưng vẫn cho phép hủy đơn hàng
            }
        }

        // Lưu trạng thái cũ để gửi email
        const oldStatus = donHang.trang_thai;

        // Cập nhật trạng thái đơn hàng thành "Đã hủy"
        const data = await prisma.donhang.update({
            where: { don_hang_id: parseInt(id) },
            data: {
                trang_thai: "Đã hủy",
                ngay_cap_nhat: new Date()
            },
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

        // Gửi email thông báo hủy đơn hàng
        if (data.email_nguoi_nhan) {
            try {
                console.log(`📧 Đang gửi email thông báo hủy đơn hàng #${data.ma_don_hang} đến ${data.email_nguoi_nhan}`);
                await sendOrderStatusUpdateEmail(data, oldStatus);
            } catch (emailError) {
                console.error(`Lỗi gửi email thông báo hủy đơn hàng #${data.ma_don_hang}:`, emailError);
            }
        }

        return res.status(200).json({
            message: "Hủy đơn hàng thành công",
            success: true,
            data: data
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

/**
 * Hàm tự động hủy đơn hàng chuyển khoản quá 15 phút chưa thanh toán và rollback số lượng
 * Được gọi từ cron job
 */
export const autoCancelExpiredBankTransferOrders = async () => {
    try {
        const now = new Date();
        // Tính thời điểm 15 phút trước
        const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);


        // Tìm các đơn hàng có:
        // - Trạng thái "Chờ thanh toán" (VNPay/SePay)
        // - Ngày đặt hàng trước 15 phút
        // - Phương thức thanh toán là VNPay/SePay hoặc chuyển khoản
        // Lấy tất cả đơn hàng có trạng thái "Chờ thanh toán" và ngày đặt hàng < 15 phút trước
        // Sau đó filter trong JavaScript vì MySQL không hỗ trợ mode: "insensitive"
        const allExpiredOrders = await prisma.donhang.findMany({
            where: {
                trang_thai: "Chờ thanh toán",
                ngay_dat_hang: {
                    lt: fifteenMinutesAgo
                },
                phuongthucthanhtoan: {
                    isNot: null // Chỉ lấy đơn hàng có phương thức thanh toán
                }
            },
            include: {
                chitietdonhang: true,
                phuongthucthanhtoan: true
            }
        });

        // Filter các đơn hàng có phương thức thanh toán là VNPay, SePay hoặc Chuyển khoản
        const expiredOrders = allExpiredOrders.filter((order) => {
            if (!order.phuongthucthanhtoan) return false;

            const tenPhuongThuc = (order.phuongthucthanhtoan.ten_phuong_thuc || '').toLowerCase();

            return (
                tenPhuongThuc.includes('vnpay') ||
                tenPhuongThuc.includes('sepay') ||
                tenPhuongThuc.includes('chuyển khoản') ||
                tenPhuongThuc.includes('chuyen khoan')
            );
        });

        if (expiredOrders.length === 0) {
            return {
                success: true,
                cancelled: 0,
                message: 'Không có đơn hàng nào cần hủy'
            };
        }


        let cancelledCount = 0;

        // Xử lý từng đơn hàng
        for (const order of expiredOrders) {
            try {
                // Lưu trạng thái cũ để gửi email
                const oldStatus = order.trang_thai;

                // Cập nhật trạng thái đơn hàng thành "Đã hủy"
                const updatedOrder = await prisma.donhang.update({
                    where: { don_hang_id: order.don_hang_id },
                    data: {
                        trang_thai: "Đã hủy",
                        ngay_cap_nhat: new Date()
                    },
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

                cancelledCount++;

                // Gửi email thông báo hủy đơn hàng (tự động hủy do quá thời hạn)
                if (updatedOrder.email_nguoi_nhan) {
                    try {
                        await sendOrderStatusUpdateEmail(updatedOrder, oldStatus);
                    } catch (emailError) {
                        console.error(`Lỗi gửi email thông báo tự động hủy đơn hàng #${updatedOrder.ma_don_hang}:`, emailError);
                    }
                }

                // Lưu ý: Với đơn hàng "Chờ thanh toán", số lượng chưa bị trừ nên không cần rollback
                // Logic này chỉ áp dụng cho VNPay/SePay khi trạng thái là "Chờ thanh toán"

            } catch (error) {
                console.error(`❌ Lỗi khi hủy đơn hàng #${order.ma_don_hang} (ID: ${order.don_hang_id}):`, error.message);
            }
        }


        return {
            success: true,
            cancelled: cancelledCount,
            message: `Đã hủy ${cancelledCount} đơn hàng quá thời hạn`
        };

    } catch (error) {
        console.error('\n❌ Lỗi khi tự động hủy đơn hàng quá thời hạn:', error);
        return {
            success: false,
            cancelled: 0,
            error: error.message
        };
    }
}