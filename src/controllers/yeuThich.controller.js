import prisma from '../config/db.js';

// Lấy tất cả sách yêu thích của khách hàng
export const getYeuThichByKhachHangId = async (req, res) => {
    try {
        const { khach_hang_id } = req.params;

        if (!khach_hang_id || isNaN(khach_hang_id)) {
            return res.status(400).json({
                message: 'ID khách hàng không hợp lệ',
                success: false,
                data: []
            });
        }

        const data = await prisma.yeuthich.findMany({
            where: {
                khach_hang_id: parseInt(khach_hang_id)
            },
            include: {
                sach: {
                    include: {
                        anhsach: {
                            orderBy: {
                                thu_tu: 'asc'
                            },
                            take: 1
                        },
                        sach_tacgia: {          // Quan hệ n-n với tác giả
                            include: {
                                tacgia: true
                            }
                        },
                        sach_nhacungcap: {      // Quan hệ n-n với nhà cung cấp
                            include: {
                                nhacungcap: true
                            }
                        },
                        sach_nguoibiendich: {   // Quan hệ n-n với người biên dịch
                            include: {
                                nguoibiendich: true
                            }
                        },
                        sach_nhaxuatban: {      // Thông tin nhà xuất bản (n-n)
                            include: {
                                nhaxuatban: true
                            }
                        },
                        sach_thuonghieu: {      // Thông tin thương hiệu (n-n)
                            include: {
                                thuonghieu: true
                            }
                        },
                        sach_ngonngu: {         // Quan hệ n-n với ngôn ngữ
                            include: {
                                ngonngu: true
                            }
                        },
                        sach_dotuoi: {          // Quan hệ n-n với độ tuổi
                            include: {
                                dotuoi: true
                            }
                        },
                        sach_danhmuc: {
                            include: {
                                danhmuc: true
                            }
                        },
                        sach_khuyenmai: {
                            include: {
                                khuyenmai: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                ngay_tao: 'desc'
            }
        });

        return res.status(200).json({
            message: 'Lấy danh sách yêu thích thành công',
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
};

// Kiểm tra sách đã có trong yêu thích chưa
export const checkYeuThich = async (req, res) => {
    try {
        const { khach_hang_id, sach_id } = req.params;

        if (!khach_hang_id || isNaN(khach_hang_id) || !sach_id || isNaN(sach_id)) {
            return res.status(400).json({
                message: 'ID không hợp lệ',
                success: false,
                data: false
            });
        }

        const yeuThich = await prisma.yeuthich.findUnique({
            where: {
                khach_hang_id_sach_id: {
                    khach_hang_id: parseInt(khach_hang_id),
                    sach_id: parseInt(sach_id)
                }
            }
        });

        return res.status(200).json({
            message: 'Kiểm tra thành công',
            success: true,
            data: !!yeuThich
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

// Thêm sách vào yêu thích
export const addYeuThich = async (req, res) => {
    try {
        const { khach_hang_id, sach_id } = req.body;

        if (!khach_hang_id || !sach_id) {
            return res.status(400).json({
                message: 'Thiếu thông tin khách hàng hoặc sách',
                success: false,
                data: null
            });
        }

        // Kiểm tra sách đã có trong yêu thích chưa
        const existing = await prisma.yeuthich.findUnique({
            where: {
                khach_hang_id_sach_id: {
                    khach_hang_id: parseInt(khach_hang_id),
                    sach_id: parseInt(sach_id)
                }
            }
        });

        if (existing) {
            return res.status(400).json({
                message: 'Sách đã có trong danh sách yêu thích',
                success: false,
                data: existing
            });
        }

        // Kiểm tra sách có tồn tại không
        const sach = await prisma.sach.findUnique({
            where: { sach_id: parseInt(sach_id) }
        });

        if (!sach) {
            return res.status(404).json({
                message: 'Không tìm thấy sách',
                success: false,
                data: null
            });
        }

        const data = await prisma.yeuthich.create({
            data: {
                khach_hang_id: parseInt(khach_hang_id),
                sach_id: parseInt(sach_id)
            },
            include: {
                sach: {
                    include: {
                        anhsach: {
                            orderBy: {
                                thu_tu: 'asc'
                            },
                            take: 1
                        },
                        sach_tacgia: {          // Quan hệ n-n với tác giả
                            include: {
                                tacgia: true
                            }
                        },
                        sach_nhacungcap: {      // Quan hệ n-n với nhà cung cấp
                            include: {
                                nhacungcap: true
                            }
                        },
                        sach_nguoibiendich: {   // Quan hệ n-n với người biên dịch
                            include: {
                                nguoibiendich: true
                            }
                        },
                        sach_nhaxuatban: {      // Thông tin nhà xuất bản (n-n)
                            include: {
                                nhaxuatban: true
                            }
                        },
                        sach_thuonghieu: {      // Thông tin thương hiệu (n-n)
                            include: {
                                thuonghieu: true
                            }
                        },
                        sach_dotuoi: {          // Quan hệ n-n với độ tuổi
                            include: {
                                dotuoi: true
                            }
                        },
                        sach_ngonngu: {         // Quan hệ n-n với ngôn ngữ
                            include: {
                                ngonngu: true
                            }
                        },
                        sach_danhmuc: {
                            include: {
                                danhmuc: true
                            }
                        }
                    }
                }
            }
        });

        return res.status(201).json({
            message: 'Thêm vào yêu thích thành công',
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
};

// Xóa sách khỏi yêu thích
export const removeYeuThich = async (req, res) => {
    try {
        const { khach_hang_id, sach_id } = req.body;

        if (!khach_hang_id || !sach_id) {
            return res.status(400).json({
                message: 'Thiếu thông tin khách hàng hoặc sách',
                success: false,
                data: null
            });
        }

        const yeuThich = await prisma.yeuthich.findUnique({
            where: {
                khach_hang_id_sach_id: {
                    khach_hang_id: parseInt(khach_hang_id),
                    sach_id: parseInt(sach_id)
                }
            }
        });

        if (!yeuThich) {
            return res.status(404).json({
                message: 'Không tìm thấy trong danh sách yêu thích',
                success: false,
                data: null
            });
        }

        await prisma.yeuthich.delete({
            where: {
                yeu_thich_id: yeuThich.yeu_thich_id
            }
        });

        return res.status(200).json({
            message: 'Xóa khỏi yêu thích thành công',
            success: true,
            data: null
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

// Xóa tất cả yêu thích của khách hàng
export const removeAllYeuThich = async (req, res) => {
    try {
        const { khach_hang_id } = req.params;

        if (!khach_hang_id || isNaN(khach_hang_id)) {
            return res.status(400).json({
                message: 'ID khách hàng không hợp lệ',
                success: false,
                data: null
            });
        }

        await prisma.yeuthich.deleteMany({
            where: {
                khach_hang_id: parseInt(khach_hang_id)
            }
        });

        return res.status(200).json({
            message: 'Xóa tất cả yêu thích thành công',
            success: true,
            data: null
        });
    } catch (error) {
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

