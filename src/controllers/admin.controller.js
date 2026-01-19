import prisma from "../config/db.js"; // Import Prisma Client
import bcrypt from "bcrypt";          // Dùng để so sánh mật khẩu băm
import jwt from "jsonwebtoken";       // Dùng để tạo và xác thực token JWT


export const loginAdmin = async (req, res) => {
    try {
        // Dữ liệu đầu vào
        const { email, mat_khau } = req.body;

        // Kiểm tra dữ liệu đầu vào
        if (!email || !mat_khau) {
            return res.status(400).json({
                message: "Vui lòng nhập đầy đủ thông tin",
                success: false
            });
        }

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Email không hợp lệ",
                success: false
            });
        }

        // Validation password length
        if (mat_khau.length < 6) {
            return res.status(400).json({
                message: "Mật khẩu phải có ít nhất 6 ký tự",
                success: false
            });
        }

        // Tìm quản trị viên bằng email
        const admin = await prisma.quantrivien.findUnique({
            where: { email }
        });

        // Kiểm tra admin có tồn tại trong DB không
        if (!admin) {
            return res.status(401).json({
                message: "Email hoặc mật khẩu không chính xác",
                success: false
            });
        }

        // Kiểm tra trạng thái tài khoản
        if (admin.trang_thai !== true) {
            return res.status(401).json({
                message: "Tài khoản đã bị khóa",
                success: false
            });
        }

        // Kiểm tra mật khẩu có tồn tại không
        if (!admin.mat_khau_bam) {
            return res.status(401).json({
                message: "Tài khoản chưa được thiết lập mật khẩu",
                success: false
            });
        }

        // So sánh mật khẩu
        const passwordString = String(mat_khau);
        const isMatch = await bcrypt.compare(passwordString, admin.mat_khau_bam);

        // Kiểm tra mật khẩu có khớp không
        if (!isMatch) {
            return res.status(401).json({
                message: "Email hoặc mật khẩu không chính xác",
                success: false
            });
        }

        // Tạo token JWT
        const token = jwt.sign(
            {
                id: admin.admin_id,
                username: admin.ten_dang_nhap,
                email: admin.email,
                role: 'admin'
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Trả kết quả đăng nhập
        res.json({
            message: "Đăng nhập thành công",
            success: true,
            token,
            admin: {
                id: admin.admin_id,
                ten_dang_nhap: admin.ten_dang_nhap,
                ten_hien_thi: admin.ten_hien_thi,
                email: admin.email,
            },
        });
    } catch (error) {
        console.error("Lỗi đăng nhập admin:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Xác thực token JWT
export const verifyAdminToken = async (req, res) => {
    try {
        // Lấy admin từ middleware sau khi xác thực JWT
        const admin = req.admin;

        if (!admin || !admin.id) {
            return res.status(401).json({
                message: "Token không hợp lệ",
                success: false
            });
        }

        // Kiểm tra admin có tồn tại trong DB không
        const adminData = await prisma.quantrivien.findUnique({
            where: { admin_id: admin.id },
            select: {
                admin_id: true,
                ten_dang_nhap: true,
                ten_hien_thi: true,
                email: true,
                trang_thai: true
            }
        });

        if (!adminData) {
            return res.status(401).json({
                message: "Admin không tồn tại",
                success: false
            });
        }

        if (adminData.trang_thai !== true) {
            return res.status(401).json({
                message: "Tài khoản admin đã bị khóa",
                success: false
            });
        }

        // Token hợp lệ
        res.json({
            message: "Token hợp lệ",
            success: true,
            admin: {
                id: adminData.admin_id,
                ten_dang_nhap: adminData.ten_dang_nhap,
                ten_hien_thi: adminData.ten_hien_thi,
                email: adminData.email,
            }
        });
    } catch (error) {
        console.error("Lỗi xác thực token admin:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};


export const logoutAdmin = async (req, res) => {
    try {
        // Không cần xử lý server-side (JWT không lưu trạng thái)
        // Client chỉ cần xóa token trong localStorage / cookie
        res.json({
            message: "Đăng xuất thành công",
            success: true
        });
    } catch (error) {
        console.error("Lỗi đăng xuất admin:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};


export const getCurrentAdmin = async (req, res) => {
    try {
        const admin = req.admin; // Lấy từ middleware sau khi xác thực JWT

        if (!admin || !admin.id) {
            return res.status(401).json({
                message: "Token không hợp lệ",
                success: false
            });
        }

        // Lấy thông tin từ DB
        const adminData = await prisma.quantrivien.findUnique({
            where: { admin_id: admin.id },
            select: {
                admin_id: true,
                ten_dang_nhap: true,
                ten_hien_thi: true,
                email: true,
                ngay_tao: true,
                trang_thai: true
            }
        });

        if (!adminData) {
            return res.status(404).json({
                message: "Admin không tồn tại",
                success: false
            });
        }

        // Kiểm tra trạng thái tài khoản
        if (adminData.trang_thai !== true) {
            return res.status(401).json({
                message: "Tài khoản admin đã bị khóa",
                success: false
            });
        }

        res.json({
            message: "Lấy thông tin admin thành công",
            success: true,
            admin: {
                id: adminData.admin_id,
                ten_dang_nhap: adminData.ten_dang_nhap,
                ten_hien_thi: adminData.ten_hien_thi,
                email: adminData.email,
                ngay_tao: adminData.ngay_tao
            }
        });
    } catch (error) {
        console.error("Lỗi lấy thông tin admin:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Lấy thống kê dashboard
/**
 * Cập nhật email admin
 */
export const updateAdminEmail = async (req, res) => {
    try {
        const { email } = req.body;
        const adminId = req.user?.id; // Lấy ID từ token

        // Kiểm tra dữ liệu đầu vào
        if (!email) {
            return res.status(400).json({
                message: "Email không được để trống",
                success: false
            });
        }

        // Kiểm tra định dạng email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                message: "Email không hợp lệ",
                success: false
            });
        }

        // Kiểm tra email đã tồn tại chưa (trừ admin hiện tại)
        const existingAdmin = await prisma.quantrivien.findFirst({
            where: {
                email: email,
                NOT: {
                    admin_id: adminId
                }
            }
        });

        if (existingAdmin) {
            return res.status(400).json({
                message: "Email này đã được sử dụng bởi admin khác",
                success: false
            });
        }

        // Cập nhật email
        const updatedAdmin = await prisma.quantrivien.update({
            where: { admin_id: adminId },
            data: {
                email: email,
                ngay_cap_nhat: new Date()
            },
            select: {
                admin_id: true,
                ten_dang_nhap: true,
                ten_hien_thi: true,
                email: true
            }
        });

        return res.json({
            message: "Cập nhật email thành công",
            success: true,
            admin: updatedAdmin
        });
    } catch (error) {
        console.error("Lỗi cập nhật email admin:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

export const getDashboardStats = async (req, res) => {
    try {
        // Lấy tham số month và year từ query (nếu có)
        // Format: month = 1-12, year = YYYY
        // Nếu không có thì dùng tháng hiện tại
        const now = new Date();
        let selectedYear = parseInt(req.query.year) || now.getFullYear();
        let selectedMonth = parseInt(req.query.month) || (now.getMonth() + 1);

        // Lấy tham số compareMonth và compareYear để so sánh (nếu có)
        let compareYear = req.query.compareYear ? parseInt(req.query.compareYear) : null;
        let compareMonth = req.query.compareMonth ? parseInt(req.query.compareMonth) : null;

        // Validate month và year
        if (selectedMonth < 1 || selectedMonth > 12) {
            selectedMonth = now.getMonth() + 1;
        }
        if (selectedYear < 2000 || selectedYear > 2100) {
            selectedYear = now.getFullYear();
        }

        // Validate compareMonth và compareYear
        if (compareMonth !== null && (compareMonth < 1 || compareMonth > 12)) {
            compareMonth = null;
        }
        if (compareYear !== null && (compareYear < 2000 || compareYear > 2100)) {
            compareYear = null;
        }

        // Tính toán thời gian: tháng được chọn
        // Bắt đầu: ngày 1 tháng được chọn, 00:00:00
        const selectedMonthStart = new Date(selectedYear, selectedMonth - 1, 1, 0, 0, 0, 0);
        // Kết thúc: ngày cuối tháng được chọn, 23:59:59.999
        // Cách tính: tháng tiếp theo, ngày 0 = ngày cuối của tháng trước
        const lastDayOfMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        const selectedMonthEnd = new Date(selectedYear, selectedMonth - 1, lastDayOfMonth, 23, 59, 59, 999);

        // Tính tháng so sánh (nếu có compareMonth/compareYear thì dùng, không thì dùng tháng trước)
        let compareMonthStart, compareMonthEnd;
        let compareMonthNum, compareYearNum;

        if (compareMonth !== null && compareYear !== null) {
            // So sánh với tháng được chọn
            compareMonthNum = compareMonth;
            compareYearNum = compareYear;
            compareMonthStart = new Date(compareYear, compareMonth - 1, 1, 0, 0, 0, 0);
            const lastDayOfCompareMonth = new Date(compareYear, compareMonth, 0).getDate();
            compareMonthEnd = new Date(compareYear, compareMonth - 1, lastDayOfCompareMonth, 23, 59, 59, 999);
        } else {
            // Mặc định so sánh với tháng trước
            compareMonthNum = selectedMonth - 1;
            compareYearNum = selectedYear;
            if (compareMonthNum < 1) {
                compareMonthNum = 12;
                compareYearNum = selectedYear - 1;
            }
            compareMonthStart = new Date(compareYearNum, compareMonthNum - 1, 1, 0, 0, 0, 0);
            const lastDayOfCompareMonth = new Date(compareYearNum, compareMonthNum, 0).getDate();
            compareMonthEnd = new Date(compareYearNum, compareMonthNum - 1, lastDayOfCompareMonth, 23, 59, 59, 999);
        }

        // Lấy tổng số sách
        const totalSach = await prisma.sach.count({
            where: {
                trang_thai: true
            }
        });

        // Lấy số sách tháng được chọn
        const sachThangNay = await prisma.sach.count({
            where: {
                trang_thai: true,
                ngay_tao: {
                    gte: selectedMonthStart,
                    lte: selectedMonthEnd
                }
            }
        });

        // Lấy số sách tháng so sánh
        const sachThangSoSanh = await prisma.sach.count({
            where: {
                trang_thai: true,
                ngay_tao: {
                    gte: compareMonthStart,
                    lte: compareMonthEnd
                }
            }
        });

        // Tính phần trăm thay đổi sách
        let changeSach = '+0%';
        if (sachThangSoSanh > 0) {
            const change = ((sachThangNay - sachThangSoSanh) / sachThangSoSanh) * 100;
            changeSach = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
        } else if (sachThangNay > 0) {
            changeSach = `+100%`;
        }

        // Lấy tổng số đơn hàng
        const totalDonHang = await prisma.donhang.count();

        // Lấy số đơn hàng tháng được chọn
        const donHangThangNay = await prisma.donhang.count({
            where: {
                ngay_dat_hang: {
                    gte: selectedMonthStart,
                    lte: selectedMonthEnd
                }
            }
        });

        // Lấy số đơn hàng tháng so sánh
        const donHangThangSoSanh = await prisma.donhang.count({
            where: {
                ngay_dat_hang: {
                    gte: compareMonthStart,
                    lte: compareMonthEnd
                }
            }
        });

        // Tính phần trăm thay đổi đơn hàng
        let changeDonHang = '+0%';
        if (donHangThangSoSanh > 0) {
            const change = ((donHangThangNay - donHangThangSoSanh) / donHangThangSoSanh) * 100;
            changeDonHang = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
        } else if (donHangThangNay > 0) {
            changeDonHang = `+100%`;
        }

        // Lấy tổng số khách hàng
        const totalKhachHang = await prisma.khachhang.count({
            where: {
                trang_thai: true
            }
        });

        // Lấy số khách hàng tháng được chọn
        const khachHangThangNay = await prisma.khachhang.count({
            where: {
                trang_thai: true,
                AND: [
                    {
                        ngay_tham_gia: {
                            not: null
                        }
                    },
                    {
                        ngay_tham_gia: {
                            gte: selectedMonthStart
                        }
                    },
                    {
                        ngay_tham_gia: {
                            lte: selectedMonthEnd
                        }
                    }
                ]
            }
        });

        // Lấy số khách hàng tháng so sánh
        const khachHangThangSoSanh = await prisma.khachhang.count({
            where: {
                trang_thai: true,
                AND: [
                    {
                        ngay_tham_gia: {
                            not: null
                        }
                    },
                    {
                        ngay_tham_gia: {
                            gte: compareMonthStart
                        }
                    },
                    {
                        ngay_tham_gia: {
                            lte: compareMonthEnd
                        }
                    }
                ]
            }
        });

        // Tính phần trăm thay đổi khách hàng
        let changeKhachHang = '+0%';
        if (khachHangThangSoSanh > 0) {
            const change = ((khachHangThangNay - khachHangThangSoSanh) / khachHangThangSoSanh) * 100;
            changeKhachHang = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
        } else if (khachHangThangNay > 0) {
            changeKhachHang = `+100%`;
        }

        // Tính tổng doanh thu từ các đơn hàng đã hoàn thành
        const donHangDaHoanThanh = await prisma.donhang.findMany({
            where: {
                trang_thai: {
                    in: ['Đã giao hàng', 'Hoàn thành', 'Đã xác nhận']
                }
            },
            select: {
                tong_tien: true,
                ngay_dat_hang: true
            }
        });

        // Tính tổng doanh thu
        let totalDoanhThu = 0;
        let doanhThuThangNay = 0;
        let doanhThuThangSoSanh = 0;

        donHangDaHoanThanh.forEach((donHang) => {
            const tongTien = Number(donHang.tong_tien) || 0;
            totalDoanhThu += tongTien;

            if (donHang.ngay_dat_hang) {
                const ngayDatHang = new Date(donHang.ngay_dat_hang);
                if (ngayDatHang >= selectedMonthStart && ngayDatHang <= selectedMonthEnd) {
                    doanhThuThangNay += tongTien;
                } else if (ngayDatHang >= compareMonthStart && ngayDatHang <= compareMonthEnd) {
                    doanhThuThangSoSanh += tongTien;
                }
            }
        });

        // Tính phần trăm thay đổi doanh thu
        let changeDoanhThu = '+0%';
        if (doanhThuThangSoSanh > 0) {
            const change = ((doanhThuThangNay - doanhThuThangSoSanh) / doanhThuThangSoSanh) * 100;
            changeDoanhThu = change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
        } else if (doanhThuThangNay > 0) {
            changeDoanhThu = `+100%`;
        }

        const stats = {
            // Tổng (tất cả thời gian)
            totalSach,
            totalDonHang,
            totalKhachHang,
            totalDoanhThu,
            // Số liệu tháng được chọn
            sachThangChon: sachThangNay,
            donHangThangChon: donHangThangNay,
            khachHangThangChon: khachHangThangNay,
            doanhThuThangChon: doanhThuThangNay,
            // Phần trăm thay đổi
            changeSach,
            changeDonHang,
            changeKhachHang,
            changeDoanhThu,
            // Thông tin tháng
            selectedMonth,
            selectedYear,
            monthName: new Date(selectedYear, selectedMonth - 1, 1).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' }),
            compareMonth: compareMonthNum,
            compareYear: compareYearNum,
            compareMonthName: new Date(compareYearNum, compareMonthNum - 1, 1).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' }),
            currentTime: new Date().toISOString()
        };

        res.json({
            message: "Lấy thống kê thành công",
            success: true,
            data: stats
        });
    } catch (error) {
        console.error("Lỗi lấy thống kê:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Lấy danh sách các tháng có doanh thu (để hiển thị trong dropdown)
export const getMonthsWithRevenue = async (req, res) => {
    try {
        // Lấy tất cả đơn hàng đã hoàn thành
        const donHangDaHoanThanh = await prisma.donhang.findMany({
            where: {
                trang_thai: {
                    in: ['Đã giao hàng', 'Hoàn thành', 'Đã xác nhận']
                },
                ngay_dat_hang: {
                    not: null
                }
            },
            select: {
                tong_tien: true,
                ngay_dat_hang: true
            }
        });

        // Nhóm theo tháng/năm và tính tổng doanh thu
        const monthsRevenue = new Map();

        donHangDaHoanThanh.forEach((donHang) => {
            if (donHang.ngay_dat_hang) {
                const date = new Date(donHang.ngay_dat_hang);
                const year = date.getFullYear();
                const month = date.getMonth() + 1;
                const key = `${year}-${month}`;

                const tongTien = Number(donHang.tong_tien) || 0;
                if (tongTien > 0) {
                    if (monthsRevenue.has(key)) {
                        monthsRevenue.set(key, monthsRevenue.get(key) + tongTien);
                    } else {
                        monthsRevenue.set(key, tongTien);
                    }
                }
            }
        });

        // Chuyển đổi thành mảng và sắp xếp theo thời gian (mới nhất trước)
        const monthsList = Array.from(monthsRevenue.entries())
            .map(([key, revenue]) => {
                const [year, month] = key.split('-').map(Number);
                return {
                    year,
                    month,
                    revenue,
                    monthName: new Date(year, month - 1, 1).toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })
                };
            })
            .sort((a, b) => {
                if (b.year !== a.year) return b.year - a.year;
                return b.month - a.month;
            });

        res.json({
            message: "Lấy danh sách tháng có doanh thu thành công",
            success: true,
            data: monthsList
        });
    } catch (error) {
        console.error("Lỗi lấy danh sách tháng có doanh thu:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// Lấy thống kê công khai (không cần đăng nhập)
export const getPublicStats = async (req, res) => {
    try {
        // Lấy tổng số khách hàng (chỉ đếm khách hàng đang hoạt động)
        const totalKhachHang = await prisma.khachhang.count({
            where: {
                trang_thai: true
            }
        });

        // Tính tổng số sách đã bán từ các đơn hàng đã hoàn thành
        // Lấy tất cả chi tiết đơn hàng từ các đơn hàng đã hoàn thành
        const donHangDaHoanThanh = await prisma.donhang.findMany({
            where: {
                trang_thai: {
                    in: ['Đã giao hàng', 'Hoàn thành', 'Đã xác nhận']
                }
            },
            include: {
                chitietdonhang: {
                    select: {
                        so_luong: true
                    }
                }
            }
        });

        // Tính tổng số sách đã bán từ chi tiết đơn hàng
        let totalSachDaBan = 0;
        donHangDaHoanThanh.forEach((donHang) => {
            if (donHang.chitietdonhang && donHang.chitietdonhang.length > 0) {
                donHang.chitietdonhang.forEach((item) => {
                    totalSachDaBan += Number(item.so_luong) || 0;
                });
            }
        });

        const stats = {
            totalKhachHang,
            totalSachDaBan
        };

        res.json({
            message: "Lấy thống kê công khai thành công",
            success: true,
            data: stats
        });
    } catch (error) {
        console.error("Lỗi lấy thống kê công khai:", error);
        res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};