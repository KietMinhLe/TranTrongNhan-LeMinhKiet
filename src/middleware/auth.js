import jwt from "jsonwebtoken";
import prisma from "../config/db.js";

// Middleware xác thực JWT cho admin
export const authenticateAdmin = (req, res, next) => {
    try {
        // Lấy token từ header Authorization
        const token = req.header("Authorization")?.replace("Bearer ", "");

        // Kiểm tra token có tồn tại không
        if (!token) {
            return res.status(401).json({ 
                message: "Không có token xác thực",
                success: false
            });
        }

        // Kiểm tra JWT_SECRET có tồn tại không
        if (!process.env.JWT_SECRET) {
            console.error("authenticateAdmin: JWT_SECRET không tồn tại trong biến môi trường");
            return res.status(500).json({
                message: "Lỗi cấu hình server",
                success: false
            });
        }

        // Giải mã token
        const decoded = jwt.verify(token, process.env.JWT_SECRET); // Giải mã token
        req.admin = decoded; // Lưu decoded vào req.admin
        next(); // Tiếp tục middleware
    } catch (error) {
        // Kiểm tra lỗi nếu token đã hết hạn
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({ message: "Token đã hết hạn" }); // Trả về lỗi nếu token đã hết hạn
        }
        // Kiểm tra lỗi JsonWebTokenError
        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({ message: "Token không hợp lệ" }); // Trả về lỗi nếu token không hợp lệ
        }
        // Trả về lỗi
        return res.status(500).json({ message: "Lỗi xác thực token" }); // Trả về lỗi nếu có lỗi khác
    }
};

// Middleware xác thực JWT cho user thường
export const authenticateUser = async (req, res, next) => {
    try {
        // Lấy token từ header Authorization (thử nhiều cách)
        let token = req.header("Authorization") || req.header("authorization");

        // Nếu không có, thử lấy từ req.headers
        if (!token && req.headers.authorization) {
            token = req.headers.authorization;
        }

        // Loại bỏ "Bearer " prefix nếu có
        if (token) {
            token = token.replace("Bearer ", "").replace("bearer ", "").trim();
        }

        // Kiểm tra token có tồn tại không
        if (!token || token === 'null' || token === 'undefined') {
            console.error("authenticateUser: No token provided", {
                hasAuthHeader: !!req.header("Authorization"),
                hasAuthHeaderLower: !!req.header("authorization"),
                headersKeys: Object.keys(req.headers)
            });
            return res.status(401).json({
                message: "Không có token xác thực",
                success: false
            });
        }

        // Kiểm tra JWT_SECRET có tồn tại không
        if (!process.env.JWT_SECRET) {
            console.error("authenticateUser: JWT_SECRET không tồn tại trong biến môi trường");
            return res.status(500).json({
                message: "Lỗi cấu hình server",
                success: false
            });
        }

        // Giải mã token
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (verifyError) {
            console.error("authenticateUser: Token xác thực thất bại", {
                errorName: verifyError.name,
                errorMessage: verifyError.message,
                tokenPreview: token.substring(0, 20) + "..."
            });
            throw verifyError;
        }


        // Kiểm tra decoded có id không
        if (!decoded) {
            console.error("authenticateUser: Decoded token là null hoặc undefined");
            return res.status(401).json({
                message: "Token không hợp lệ - không thể giải mã",
                success: false
            });
        }

        // Kiểm tra trạng thái tài khoản khách hàng (chỉ kiểm tra nếu role là 'customer')
        if (decoded.role === 'customer') {
            try {
                const khachHang = await prisma.khachhang.findUnique({
                    where: { khach_hang_id: decoded.id },
                    select: { trang_thai: true }
                });

                if (!khachHang) {
                    return res.status(401).json({
                        message: "Khách hàng không tồn tại",
                        success: false
                    });
                }

                if (khachHang.trang_thai !== true) {
                    return res.status(403).json({
                        message: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
                        success: false,
                        code: "ACCOUNT_LOCKED"
                    });
                }
            } catch (dbError) {
                console.error("authenticateUser: Database error checking account status", dbError);
                // Không chặn request nếu có lỗi database, để tránh làm gián đoạn hệ thống
                // Chỉ log lỗi và tiếp tục
            }
        }

        req.user = decoded; // Lưu decoded vào req.user
        next(); // Tiếp tục middleware
    } catch (error) {
        // Kiểm tra lỗi
        if (error.name === "TokenExpiredError") {
            console.error("authenticateUser: Token expired");
            return res.status(401).json({
                message: "Token đã hết hạn. Vui lòng đăng nhập lại.",
                success: false
            });
        }
        // Kiểm tra lỗi JsonWebTokenError
        if (error.name === "JsonWebTokenError") {
            console.error("authenticateUser: Invalid token", error.message);
            return res.status(401).json({
                message: "Token không hợp lệ",
                success: false
            });
        }
        // Trả về lỗi
        console.error("authenticateUser: Unexpected error", error);
        return res.status(500).json({
            message: "Lỗi xác thực token",
            success: false
        });
    }
};

// Middleware xác thực JWT cho user thường (OPTIONAL - không bắt buộc token)
// Nếu có token hợp lệ, sẽ set req.user
// Nếu không có token hoặc token không hợp lệ, vẫn tiếp tục (không block request)
export const authenticateUserOptional = async (req, res, next) => {
    try {
        // Lấy token từ header Authorization (thử nhiều cách)
        let token = req.header("Authorization") || req.header("authorization");

        // Nếu không có, thử lấy từ req.headers
        if (!token && req.headers.authorization) {
            token = req.headers.authorization;
        }

        // Loại bỏ "Bearer " prefix nếu có
        if (token) {
            token = token.replace("Bearer ", "").replace("bearer ", "").trim();
        }

        // Nếu không có token, tiếp tục mà không set req.user
        if (!token || token === 'null' || token === 'undefined') {
            // Không có token - không phải lỗi, chỉ là optional
            return next();
        }

        // Kiểm tra JWT_SECRET có tồn tại không
        if (!process.env.JWT_SECRET) {
            console.error("authenticateUserOptional: JWT_SECRET không tồn tại trong biến môi trường");
            // Không block request, chỉ log lỗi
            return next();
        }

        // Giải mã token
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (verifyError) {
            // Token không hợp lệ - không phải lỗi nghiêm trọng, chỉ là optional
            // Không log error để tránh spam log
            return next();
        }

        // Kiểm tra decoded có id không
        if (!decoded) {
            return next();
        }

        // Kiểm tra trạng thái tài khoản khách hàng (chỉ kiểm tra nếu role là 'customer')
        if (decoded.role === 'customer') {
            try {
                const khachHang = await prisma.khachhang.findUnique({
                    where: { khach_hang_id: decoded.id },
                    select: { trang_thai: true }
                });

                // Nếu tài khoản bị khóa, vẫn set req.user nhưng có thể check sau
                if (khachHang && khachHang.trang_thai !== true) {
                    // Tài khoản bị khóa - vẫn set req.user để controller có thể xử lý
                    req.user = decoded;
                    return next();
                }
            } catch (dbError) {
                console.error("authenticateUserOptional: Database error checking account status", dbError);
                // Không block request, chỉ log lỗi
            }
        }

        req.user = decoded; // Lưu decoded vào req.user
        next(); // Tiếp tục middleware
    } catch (error) {
        // Bất kỳ lỗi nào cũng không block request (vì đây là optional)
        console.error("authenticateUserOptional: Error (non-blocking):", error.message);
        next(); // Vẫn tiếp tục
    }
};
