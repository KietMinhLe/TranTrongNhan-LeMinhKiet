import prisma from "../config/db.js"; // Import Prisma Client để thao tác với database
import { sendNewBookNotificationToSubscribers } from "../services/email.service.js";

// Hàm tạo slug từ tên sách
function createSlug(text) {
    if (!text) return '';

    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Loại bỏ dấu
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9\s-]/g, '') // Loại bỏ ký tự đặc biệt
        .replace(/\s+/g, '-') // Thay khoảng trắng bằng dấu gạch ngang
        .replace(/-+/g, '-') // Loại bỏ nhiều dấu gạch ngang liên tiếp
        .trim()
        .replace(/^-+|-+$/g, ''); // Loại bỏ dấu gạch ngang ở đầu và cuối
}

// Hàm tạo slug unique (thêm số nếu trùng)
async function generateUniqueSlug(baseSlug, sachId = null) {
    let slug = baseSlug;

    // Nếu slug rỗng, tạo từ ID hoặc tên mặc định
    if (!slug) {
        slug = sachId ? `sach-${sachId}` : 'sach';
    }

    let counter = 1;
    let uniqueSlug = slug;

    // Kiểm tra slug đã tồn tại chưa
    while (true) {
        const existing = await prisma.sach.findUnique({
            where: { slug: uniqueSlug }
        });

        // Nếu không có sách nào dùng slug này, hoặc là chính sách đang cập nhật
        if (!existing || (sachId && existing.sach_id === sachId)) {
            break;
        }

        // Nếu trùng, thêm số vào cuối
        uniqueSlug = `${slug}-${counter}`;
        counter++;

        // Giới hạn số lần thử để tránh vòng lặp vô hạn
        if (counter > 1000) {
            uniqueSlug = `${slug}-${sachId || Date.now()}`;
            break;
        }
    }

    return uniqueSlug;
}

// Lấy tất cả sách trong hệ thống (hỗ trợ lọc theo nhiều danh mục, nhiều tác giả và nhiều ngôn ngữ)
// Query params: 
//   - categories: danh sách ID danh mục, cách nhau bởi dấu phẩy (ví dụ: ?categories=1,2,3)
//   - tac-gia: danh sách ID tác giả, cách nhau bởi dấu phẩy (ví dụ: ?tac-gia=1,2,3)
//   - languages: danh sách ID ngôn ngữ, cách nhau bởi dấu phẩy (ví dụ: ?languages=1,2,3)
export const getAllSach = async (req, res) => {
    try {
        const { categories, 'tac-gia': tacGia, languages } = req.query;

        // Xây dựng điều kiện where
        const whereConditions = {
            trang_thai: true // Chỉ lấy sách đang hoạt động
        };

        // Lọc theo nhiều danh mục - sách phải thuộc ít nhất một trong các danh mục
        if (categories) {
            const danhMucIds = categories
                .toString()
                .split(',')
                .map(id => parseInt(id.trim(), 10))
                .filter(id => !isNaN(id) && id > 0);

            if (danhMucIds.length > 0) {
                whereConditions.sach_danhmuc = {
                    some: {
                        danh_muc_id: {
                            in: danhMucIds
                        }
                    }
                };
            }
        }

        // Lọc theo nhiều tác giả - sách phải thuộc ít nhất một trong các tác giả
        if (tacGia) {
            const tacGiaIds = tacGia
                .toString()
                .split(',')
                .map(id => parseInt(id.trim(), 10))
                .filter(id => !isNaN(id) && id > 0);

            if (tacGiaIds.length > 0) {
                whereConditions.sach_tacgia = {
                    // sử dụng some để lấy ra các sách có ít nhất một tác giả trong danh sách tacGiaIds
                    // tac_gia_id là id của tác giả trong bảng tacgia
                    // in: tacGiaIds là danh sách id của tác giả trong bảng tacgia
                    // some: { tac_gia_id: { in: tacGiaIds } } là điều kiện để lấy ra các sách có ít nhất một tác giả trong danh sách tacGiaIds
                    some: {
                        tac_gia_id: {
                            in: tacGiaIds
                        }
                    }
                };
            }
        }

        // Lọc theo nhiều ngôn ngữ - sách phải thuộc ít nhất một trong các ngôn ngữ
        if (languages) {
            const ngonNguIds = languages
                .toString()
                .split(',')
                .map(id => parseInt(id.trim(), 10))
                .filter(id => !isNaN(id) && id > 0);

            if (ngonNguIds.length > 0) {
                whereConditions.sach_ngonngu = {
                    some: {
                        ngon_ngu_id: {
                            in: ngonNguIds
                        }
                    }
                };
            }
        }

        // Query lấy tất cả sách kèm thông tin liên quan
        const data = await prisma.sach.findMany({
            where: whereConditions,
            include: {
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
                sach_dotuoi: {          // Thông tin độ tuổi (n-n)
                    include: {
                        dotuoi: true
                    }
                },
                sach_ngonngu: {         // Thông tin ngôn ngữ (n-n)
                    include: {
                        ngonngu: true
                    }
                },
                sach_danhmuc: {         // Danh mục của sách
                    include: {
                        danhmuc: true   // Chi tiết danh mục
                    }
                },
                anhsach: {              // Ảnh của sách
                    orderBy: {
                        thu_tu: 'asc'   // Sắp xếp theo thứ tự tăng dần
                    },
                    take: 1              // Chỉ lấy ảnh đầu tiên cho danh sách (tối ưu hiệu suất)
                }
            },
            orderBy: {
                ten_sach: 'asc'         // Sắp xếp theo tên sách mặc định
            }
        });

        // Trả về danh sách sách thành công (kể cả khi rỗng)
        return res.status(200).json({
            message: data.length === 0 ? "Không có sách nào phù hợp" : "Lấy tất cả sách thành công",
            success: true,
            data: data
        });
    } catch (error) {
        // Xử lý lỗi server
        console.error('Error in getAllSach:', error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Sắp xếp danh sách sách theo tiêu chí
export const sortSach = async (req, res) => {
    try {
        const { sortBy, order } = req.query; // Lấy tham số sắp xếp từ query string

        // Kiểm tra tham số sortBy và order có được cung cấp không
        if (!sortBy || !order) {
            return res.status(400).json({
                message: "Thiếu tham số sortBy hoặc order",
                success: false
            });
        }

        // Kiểm tra tham số sortBy có hợp lệ không (chỉ cho phép các trường được định nghĩa)
        const allowedSortFields = ['sach_id', 'ten_sach', 'tacgia_id', 'nhaxuatban_id', 'thuonghieu_id', 'nhacungcap_id', 'danhmuc_id', 'ngay_tao'];
        if (!allowedSortFields.includes(sortBy)) {
            return res.status(400).json({
                message: "Tham số sortBy không hợp lệ",
                success: false
            });
        }

        // Kiểm tra tham số order có hợp lệ không (chỉ cho phép asc hoặc desc)
        if (!['asc', 'desc'].includes(order)) {
            return res.status(400).json({
                message: "Tham số order không hợp lệ",
                success: false
            });
        }

        // Xây dựng object orderBy để truyền vào Prisma
        const orderBy = {};
        orderBy[sortBy] = order; // Ví dụ: { ten_sach: 'asc' }

        // Lấy dữ liệu với sắp xếp
        const data = await prisma.sach.findMany({
            include: {
                sach_tacgia: {
                    include: {
                        tacgia: true
                    }
                },
                sach_nhaxuatban: {
                    include: {
                        nhaxuatban: true
                    }
                },
                sach_thuonghieu: {
                    include: {
                        thuonghieu: true
                    }
                },
                sach_nhacungcap: {
                    include: {
                        nhacungcap: true
                    }
                },
                sach_dotuoi: {
                    include: {
                        dotuoi: true
                    }
                },
                sach_ngonngu: {
                    include: {
                        ngonngu: true
                    }
                },
                sach_nguoibiendich: {
                    include: {
                        nguoibiendich: true
                    }
                },
                sach_danhmuc: {
                    include: {
                        danhmuc: true
                    }
                }
            },
            orderBy: orderBy
        });

        return res.status(200).json({
            message: "Sắp xếp sách thành công",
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

// Tìm kiếm sách (FULLTEXT trên tên sách + mô tả + tác giả + danh mục + nhà xuất bản + thương hiệu, kèm fallback LIKE)
// Cần tạo index FULLTEXT một lần trên DB MySQL (đã có trong file migration):
//  ALTER TABLE sach       ADD FULLTEXT INDEX idx_fulltext_sach       (ten_sach, mo_ta);
//  ALTER TABLE tacgia     ADD FULLTEXT INDEX idx_fulltext_tacgia     (ten_tac_gia);
//  ALTER TABLE danhmuc    ADD FULLTEXT INDEX idx_fulltext_danhmuc    (ten_danh_muc);
//  ALTER TABLE nhaxuatban ADD FULLTEXT INDEX idx_fulltext_nhaxuatban (ten_nha_xuat_ban);
//  ALTER TABLE thuonghieu ADD FULLTEXT INDEX idx_fulltext_thuonghieu (ten_thuong_hieu);
export const searchSach = async (req, res) => {
    try {
        // Hỗ trợ cả ?ten_sach= và ?keyword=
        const rawKeyword = (req.query.ten_sach || req.query.keyword || '').toString();
        let keyword = rawKeyword.trim();

        if (!keyword) {
            return res.status(400).json({
                message: "Từ khóa tìm kiếm không được để trống",
                success: false
            });
        }

        // Chuẩn hóa keyword: loại bỏ khoảng trắng thừa
        keyword = keyword.replace(/\s+/g, ' ').trim();

        let sachIds = [];
        let data = [];
        const keywordLower = keyword.toLowerCase();

        // Tách keyword thành các từ riêng lẻ để tìm kiếm linh hoạt hơn
        // Không bỏ qua từ ngắn, giữ lại tất cả từ (kể cả 1 ký tự) để tìm được từ đầu và từ cuối
        const keywords = keyword.split(/\s+/).filter(k => k && k.trim().length > 0);

        // Sử dụng FULLTEXT search với NATURAL LANGUAGE MODE (tốt hơn cho tiếng Việt)
        // Minimum word length thường là 3-4 ký tự, nhưng với ngram parser có thể thấp hơn
        // Hỗ trợ cả 1 từ và nhiều từ
        const useFulltext = keyword.length >= 1;
        let fulltextAvailable = false;

        // Kiểm tra xem FULLTEXT index có tồn tại không
        if (useFulltext) {
            try {
                // Kiểm tra xem index có tồn tại không
                const indexCheck = await prisma.$queryRawUnsafe(
                    `SHOW INDEX FROM sach WHERE Key_name = 'idx_fulltext_sach'`
                );
                fulltextAvailable = Array.isArray(indexCheck) && indexCheck.length > 0;
            } catch (err) {
                // Nếu không kiểm tra được, giả sử index chưa có
                fulltextAvailable = false;
            }

            // Tạm thời bỏ qua FULLTEXT search vì nó yêu cầu tất cả từ phải có
            // Chỉ sử dụng LIKE search với OR logic để tìm BẤT KỲ từ nào
            // FULLTEXT search sẽ được bật lại nếu cần tối ưu hiệu suất sau này
            fulltextAvailable = false;
        }

        try {
            // Tìm kiếm linh hoạt: chỉ cần có BẤT KỲ từ nào khớp là được
            // Ví dụ: "sách lập trình" → tìm sách có chứa "sách" HOẶC "lập" HOẶC "trình"
            // Chỉ cần có 1 từ khớp là đủ
            let likeConditions = [];
            let likeParams = [];

            // Tạo điều kiện cho từng từ riêng lẻ
            // Mỗi từ phải có trong tên sách, mô tả, tác giả, v.v.
            // Hỗ trợ tìm từ đầu, từ cuối, và từ giữa bằng cách dùng % ở cả hai đầu
            for (const word of keywords) {
                if (!word || word.length === 0) continue; // Bỏ qua từ rỗng
                const wordLower = word.toLowerCase();
                likeConditions.push(`(
                    LOWER(s.ten_sach) LIKE ? OR
                    LOWER(s.mo_ta) LIKE ? OR
                    LOWER(t.ten_tac_gia) LIKE ? OR
                    LOWER(dm.ten_danh_muc) LIKE ? OR
                    LOWER(nxb.ten_nha_xuat_ban) LIKE ? OR
                    LOWER(th.ten_thuong_hieu) LIKE ?
                )`);
                // Thêm 6 tham số cho mỗi từ (tên sách, mô tả, tác giả, danh mục, nhà xuất bản, thương hiệu)
                // % ở cả hai đầu để tìm được từ đầu, từ cuối, và từ giữa
                for (let i = 0; i < 6; i++) {
                    likeParams.push(`%${wordLower}%`);
                }
            }

            // Tìm kiếm linh hoạt: chỉ cần có BẤT KỲ từ nào khớp là được (OR logic)
            // Ví dụ: "sách lập trình" → tìm sách có chứa "sách" HOẶC "lập" HOẶC "trình"
            // Điều này giúp tìm được nhiều kết quả hơn, chỉ cần có 1 từ khớp
            const whereClause = likeConditions.length > 0
                ? `WHERE s.trang_thai = 1 AND (${likeConditions.join(' OR ')})`
                : `WHERE s.trang_thai = 1`;

            const likeRows1 = await prisma.$queryRawUnsafe(
                `
                SELECT DISTINCT s.sach_id
                FROM sach s
                LEFT JOIN sach_tacgia st ON st.sach_id = s.sach_id
                LEFT JOIN tacgia t ON t.tac_gia_id = st.tac_gia_id
                LEFT JOIN sach_danhmuc sd ON sd.sach_id = s.sach_id
                LEFT JOIN danhmuc dm ON dm.danh_muc_id = sd.danh_muc_id
                LEFT JOIN sach_nhaxuatban snxb ON snxb.sach_id = s.sach_id
                LEFT JOIN nhaxuatban nxb ON nxb.nha_xuat_ban_id = snxb.nha_xuat_ban_id
                LEFT JOIN sach_thuonghieu sth ON sth.sach_id = s.sach_id
                LEFT JOIN thuonghieu th ON th.thuong_hieu_id = sth.thuong_hieu_id
                ${whereClause}
                LIMIT 200
                `,
                ...likeParams
            );

            if (Array.isArray(likeRows1) && likeRows1.length > 0) {
                const likeIds1 = likeRows1
                    .map((r) => r.sach_id)
                    .filter((id) => typeof id === 'number' && !isNaN(id));

                likeIds1.forEach(id => {
                    if (!sachIds.includes(id)) {
                        sachIds.push(id);
                    }
                });
            }

            // Tìm kiếm với toàn bộ keyword như một cụm từ (không tách từ)
            // Hỗ trợ tìm từ đầu, từ cuối, và từ giữa
            // Ví dụ: tìm "sách" sẽ tìm được "sách giáo khoa", "từ điển sách", "sách"
            const exactMatchRows = await prisma.$queryRawUnsafe(
                `
                SELECT DISTINCT s.sach_id
                FROM sach s
                LEFT JOIN sach_tacgia st ON st.sach_id = s.sach_id
                LEFT JOIN tacgia t ON t.tac_gia_id = st.tac_gia_id
                LEFT JOIN sach_danhmuc sd ON sd.sach_id = s.sach_id
                LEFT JOIN danhmuc dm ON dm.danh_muc_id = sd.danh_muc_id
                LEFT JOIN sach_nhaxuatban snxb ON snxb.sach_id = s.sach_id
                LEFT JOIN nhaxuatban nxb ON nxb.nha_xuat_ban_id = snxb.nha_xuat_ban_id
                LEFT JOIN sach_thuonghieu sth ON sth.sach_id = s.sach_id
                LEFT JOIN thuonghieu th ON th.thuong_hieu_id = sth.thuong_hieu_id
                WHERE s.trang_thai = 1
                AND (
                    LOWER(s.ten_sach) LIKE ? OR
                    LOWER(s.mo_ta) LIKE ? OR
                    LOWER(t.ten_tac_gia) LIKE ? OR
                    LOWER(dm.ten_danh_muc) LIKE ? OR
                    LOWER(nxb.ten_nha_xuat_ban) LIKE ? OR
                    LOWER(th.ten_thuong_hieu) LIKE ?
                )
                LIMIT 200
                `,
                `%${keywordLower}%`,  // % ở cả hai đầu để tìm được từ đầu, từ cuối, và từ giữa
                `%${keywordLower}%`,
                `%${keywordLower}%`,
                `%${keywordLower}%`,
                `%${keywordLower}%`,
                `%${keywordLower}%`
            );

            if (Array.isArray(exactMatchRows) && exactMatchRows.length > 0) {
                const exactIds = exactMatchRows
                    .map((r) => r.sach_id)
                    .filter((id) => typeof id === 'number' && !isNaN(id));

                // Ưu tiên kết quả chính xác bằng cách đưa lên đầu
                exactIds.forEach(id => {
                    if (!sachIds.includes(id)) {
                        sachIds.unshift(id); // Thêm vào đầu để ưu tiên
                    } else {
                        // Nếu đã có, di chuyển lên đầu
                        const index = sachIds.indexOf(id);
                        if (index > 0) {
                            sachIds.splice(index, 1);
                            sachIds.unshift(id);
                        }
                    }
                });
            }

            // 2. Nếu có 3+ từ, tìm với các cặp từ liền nhau bằng LIKE
            // Ví dụ: "dạy làm giàu" → tìm "dạy làm" và "làm giàu"
            if (keywords.length >= 3) {
                const wordPairs = [];
                for (let i = 0; i < keywords.length - 1; i++) {
                    const pair = `${keywords[i]} ${keywords[i + 1]}`.toLowerCase();
                    wordPairs.push(pair);
                }

                // Tìm với từng cặp từ liền nhau
                for (const pair of wordPairs) {
                    try {
                        const likeRows2 = await prisma.$queryRawUnsafe(
                            `
                            SELECT DISTINCT s.sach_id
                            FROM sach s
                            LEFT JOIN sach_tacgia st ON st.sach_id = s.sach_id
                            LEFT JOIN tacgia t ON t.tac_gia_id = st.tac_gia_id
                            LEFT JOIN sach_danhmuc sd ON sd.sach_id = s.sach_id
                            LEFT JOIN danhmuc dm ON dm.danh_muc_id = sd.danh_muc_id
                            LEFT JOIN sach_nhaxuatban snxb ON snxb.sach_id = s.sach_id
                            LEFT JOIN nhaxuatban nxb ON nxb.nha_xuat_ban_id = snxb.nha_xuat_ban_id
                            LEFT JOIN sach_thuonghieu sth ON sth.sach_id = s.sach_id
                            LEFT JOIN thuonghieu th ON th.thuong_hieu_id = sth.thuong_hieu_id
                            WHERE s.trang_thai = 1
                            AND (
                                LOWER(s.ten_sach) LIKE ?
                                OR LOWER(s.mo_ta) LIKE ?
                                OR LOWER(t.ten_tac_gia) LIKE ?
                                OR LOWER(dm.ten_danh_muc) LIKE ?
                                OR LOWER(nxb.ten_nha_xuat_ban) LIKE ?
                                OR LOWER(th.ten_thuong_hieu) LIKE ?
                            )
                            LIMIT 100
                            `,
                            `%${pair}%`,
                            `%${pair}%`,
                            `%${pair}%`,
                            `%${pair}%`,
                            `%${pair}%`,
                            `%${pair}%`
                        );

                        if (Array.isArray(likeRows2) && likeRows2.length > 0) {
                            const likeIds2 = likeRows2
                                .map((r) => r.sach_id)
                                .filter((id) => typeof id === 'number' && !isNaN(id));

                            likeIds2.forEach(id => {
                                if (!sachIds.includes(id)) {
                                    sachIds.push(id);
                                }
                            });
                        }
                    } catch (pairErr) {
                        // Ignore individual pair search errors
                    }
                }
            } else if (keywords.length === 1) {
                // Nếu chỉ có 1 từ, tìm với từ đó (đã được xử lý ở trên với OR logic)
                // Không cần làm gì thêm vì đã được xử lý trong likeRows1
            } else if (keywords.length === 2) {
                // Nếu có 2 từ, tìm với cả 2 từ bằng LIKE
                const pair = keywords.join(' ').toLowerCase();
                try {
                    const likeRows2 = await prisma.$queryRawUnsafe(
                        `
                        SELECT DISTINCT s.sach_id
                        FROM sach s
                        LEFT JOIN sach_tacgia st ON st.sach_id = s.sach_id
                        LEFT JOIN tacgia t ON t.tac_gia_id = st.tac_gia_id
                        LEFT JOIN sach_danhmuc sd ON sd.sach_id = s.sach_id
                        LEFT JOIN danhmuc dm ON dm.danh_muc_id = sd.danh_muc_id
                        LEFT JOIN sach_nhaxuatban snxb ON snxb.sach_id = s.sach_id
                        LEFT JOIN nhaxuatban nxb ON nxb.nha_xuat_ban_id = snxb.nha_xuat_ban_id
                        LEFT JOIN sach_thuonghieu sth ON sth.sach_id = s.sach_id
                        LEFT JOIN thuonghieu th ON th.thuong_hieu_id = sth.thuong_hieu_id
                        WHERE s.trang_thai = 1
                        AND (
                            LOWER(s.ten_sach) LIKE ?
                            OR LOWER(s.mo_ta) LIKE ?
                            OR LOWER(t.ten_tac_gia) LIKE ?
                            OR LOWER(dm.ten_danh_muc) LIKE ?
                            OR LOWER(nxb.ten_nha_xuat_ban) LIKE ?
                            OR LOWER(th.ten_thuong_hieu) LIKE ?
                        )
                        LIMIT 200
                        `,
                        `%${pair}%`,
                        `%${pair}%`,
                        `%${pair}%`,
                        `%${pair}%`,
                        `%${pair}%`,
                        `%${pair}%`
                    );

                    if (Array.isArray(likeRows2) && likeRows2.length > 0) {
                        const likeIds2 = likeRows2
                            .map((r) => r.sach_id)
                            .filter((id) => typeof id === 'number' && !isNaN(id));

                        likeIds2.forEach(id => {
                            if (!sachIds.includes(id)) {
                                sachIds.push(id);
                            }
                        });
                    }
                } catch (pairErr) {
                    // Ignore individual pair search errors
                }
            }
        } catch (err) {
            // Ignore LIKE search errors
        }


        // Lấy dữ liệu đầy đủ
        if (sachIds.length > 0) {
            // Nếu có kết quả từ FULLTEXT hoặc LIKE, lấy dữ liệu đầy đủ
            data = await prisma.sach.findMany({
                where: {
                    sach_id: { in: sachIds },
                    trang_thai: true
                },
                include: {
                    sach_tacgia: {
                        include: {
                            tacgia: true
                        }
                    },
                    sach_nhacungcap: {
                        include: {
                            nhacungcap: true
                        }
                    },
                    sach_nguoibiendich: {
                        include: {
                            nguoibiendich: true
                        }
                    },
                    sach_nhaxuatban: {
                        include: {
                            nhaxuatban: true
                        }
                    },
                    sach_thuonghieu: {
                        include: {
                            thuonghieu: true
                        }
                    },
                    sach_dotuoi: {
                        include: {
                            dotuoi: true
                        }
                    },
                    sach_ngonngu: {
                        include: {
                            ngonngu: true
                        }
                    },
                    sach_danhmuc: {
                        include: {
                            danhmuc: true
                        }
                    },
                    anhsach: {
                        orderBy: {
                            thu_tu: 'asc'
                        },
                        take: 1
                    }
                }
            });

            // Lọc linh hoạt: chỉ cần có các từ trong keyword (không cần đúng thứ tự, không cần liên tiếp)
            data = data.filter(book => {
                const title = (book.ten_sach || '').toLowerCase();
                const desc = (book.mo_ta || '').toLowerCase();
                // Lấy tất cả tác giả (quan hệ n-n)
                const authors = book.sach_tacgia?.map(st => st.tacgia?.ten_tac_gia).filter(Boolean).join(' ') || '';
                const author = authors.toLowerCase();
                // Lấy tất cả nhà xuất bản (quan hệ n-n)
                const publishers = book.sach_nhaxuatban?.map(sn => sn.nhaxuatban?.ten_nha_xuat_ban).filter(Boolean).join(' ') || '';
                const publisher = publishers.toLowerCase();
                // Lấy tất cả thương hiệu (quan hệ n-n)
                const brands = book.sach_thuonghieu?.map(st => st.thuonghieu?.ten_thuong_hieu).filter(Boolean).join(' ') || '';
                const brand = brands.toLowerCase();
                const searchText = `${title} ${desc} ${author} ${publisher} ${brand}`.toLowerCase();

                // Kiểm tra xem có chứa cụm từ chính xác không (ưu tiên cao nhất)
                if (searchText.includes(keywordLower)) {
                    return true;
                }

                // Tìm kiếm linh hoạt: chỉ cần có BẤT KỲ từ nào khớp là được
                // Ví dụ: "sách lập trình" → tìm sách có chứa "sách" HOẶC "lập" HOẶC "trình"
                // Hỗ trợ tìm từ đầu, từ cuối, và từ giữa
                // Chỉ cần có 1 từ trong searchText là đủ
                const matchedWords = keywords.filter(word => {
                    if (!word || word.length === 0) return false;
                    const wordLower = word.toLowerCase();
                    // Tìm từ ở bất kỳ vị trí nào: đầu, giữa, hoặc cuối
                    // includes() sẽ tìm được cả từ đầu và từ cuối
                    return searchText.includes(wordLower);
                });

                // Chỉ cần có ít nhất 1 từ khớp
                return matchedWords.length > 0;
            });

            // Sắp xếp theo độ liên quan: cụm từ chính xác trước, sau đó là số từ khớp
            data.sort((a, b) => {
                const aTitle = (a.ten_sach || '').toLowerCase();
                const bTitle = (b.ten_sach || '').toLowerCase();
                const aDesc = (a.mo_ta || '').toLowerCase();
                const bDesc = (b.mo_ta || '').toLowerCase();
                // Lấy tất cả tác giả (quan hệ n-n)
                const aAuthors = a.sach_tacgia?.map(st => st.tacgia?.ten_tac_gia).filter(Boolean).join(' ') || '';
                const bAuthors = b.sach_tacgia?.map(st => st.tacgia?.ten_tac_gia).filter(Boolean).join(' ') || '';
                const aAuthor = aAuthors.toLowerCase();
                const bAuthor = bAuthors.toLowerCase();
                // Lấy tất cả nhà xuất bản (quan hệ n-n)
                const aPublishers = a.sach_nhaxuatban?.map(sn => sn.nhaxuatban?.ten_nha_xuat_ban).filter(Boolean).join(' ') || '';
                const aPublisher = aPublishers.toLowerCase();
                const bPublishers = b.sach_nhaxuatban?.map(sn => sn.nhaxuatban?.ten_nha_xuat_ban).filter(Boolean).join(' ') || '';
                const bPublisher = bPublishers.toLowerCase();
                // Lấy tất cả thương hiệu (quan hệ n-n)
                const aBrands = a.sach_thuonghieu?.map(st => st.thuonghieu?.ten_thuong_hieu).filter(Boolean).join(' ') || '';
                const aBrand = aBrands.toLowerCase();
                const bBrands = b.sach_thuonghieu?.map(st => st.thuonghieu?.ten_thuong_hieu).filter(Boolean).join(' ') || '';
                const bBrand = bBrands.toLowerCase();

                // Ưu tiên sách có cụm từ chính xác trong tên (trọng số cao nhất)
                const aHasExactInTitle = aTitle.includes(keywordLower);
                const bHasExactInTitle = bTitle.includes(keywordLower);
                if (aHasExactInTitle && !bHasExactInTitle) return -1;
                if (!aHasExactInTitle && bHasExactInTitle) return 1;

                // Ưu tiên sách có cụm từ chính xác trong mô tả, tác giả, nhà xuất bản hoặc thương hiệu
                const aHasExact = aDesc.includes(keywordLower) || aAuthor.includes(keywordLower) || aPublisher.includes(keywordLower) || aBrand.includes(keywordLower);
                const bHasExact = bDesc.includes(keywordLower) || bAuthor.includes(keywordLower) || bPublisher.includes(keywordLower) || bBrand.includes(keywordLower);
                if (aHasExact && !bHasExact) return -1;
                if (!aHasExact && bHasExact) return 1;

                // Đếm số từ khớp (trong tên, mô tả, tác giả, nhà xuất bản, thương hiệu)
                const aMatchedWords = keywords.filter(word => {
                    const wordLower = word.toLowerCase();
                    return aTitle.includes(wordLower) || aDesc.includes(wordLower) || aAuthor.includes(wordLower) || aPublisher.includes(wordLower) || aBrand.includes(wordLower);
                }).length;
                const bMatchedWords = keywords.filter(word => {
                    const wordLower = word.toLowerCase();
                    return bTitle.includes(wordLower) || bDesc.includes(wordLower) || bAuthor.includes(wordLower) || bPublisher.includes(wordLower) || bBrand.includes(wordLower);
                }).length;

                if (aMatchedWords !== bMatchedWords) {
                    return bMatchedWords - aMatchedWords; // Nhiều từ khớp hơn trước
                }

                // Nếu cả hai đều có hoặc không có, sắp xếp theo tên
                return aTitle.localeCompare(bTitle);
            });
        } else {
            // Nếu không có kết quả từ LIKE search, dùng Prisma contains như fallback cuối cùng
            if (sachIds.length === 0) {
                const searchConditions = [
                    { ten_sach: { contains: keyword } },
                    { ma_sach: { contains: keyword } },
                    { mo_ta: { contains: keyword } },
                    {
                        sach_tacgia: {
                            some: {
                                tacgia: {
                                    ten_tac_gia: { contains: keyword }
                                }
                            }
                        }
                    },
                    {
                        sach_nhaxuatban: {
                            some: {
                                nhaxuatban: {
                                    ten_nha_xuat_ban: { contains: keyword }
                                }
                            }
                        }
                    },
                    {
                        sach_thuonghieu: {
                            some: {
                                thuonghieu: {
                                    ten_thuong_hieu: { contains: keyword }
                                }
                            }
                        }
                    },
                    {
                        sach_danhmuc: {
                            some: {
                                danhmuc: {
                                    ten_danh_muc: { contains: keyword }
                                }
                            }
                        }
                    }
                ];

                data = await prisma.sach.findMany({
                    where: {
                        AND: [
                            {
                                OR: searchConditions
                            },
                            { trang_thai: true }
                        ]
                    },
                    include: {
                        sach_tacgia: {
                            include: {
                                tacgia: true
                            }
                        },
                        sach_nhacungcap: {
                            include: {
                                nhacungcap: true
                            }
                        },
                        sach_nguoibiendich: {
                            include: {
                                nguoibiendich: true
                            }
                        },
                        sach_nhaxuatban: {
                            include: {
                                nhaxuatban: true
                            }
                        },
                        sach_thuonghieu: {
                            include: {
                                thuonghieu: true
                            }
                        },
                        sach_dotuoi: {
                            include: {
                                dotuoi: true
                            }
                        },
                        sach_ngonngu: {
                            include: {
                                ngonngu: true
                            }
                        },
                        sach_danhmuc: {
                            include: {
                                danhmuc: true
                            }
                        },
                        anhsach: {
                            orderBy: {
                                thu_tu: 'asc'
                            },
                            take: 1
                        }
                    },
                    // Sắp xếp theo độ liên quan (tên sách trước)
                    orderBy: [
                        { ten_sach: 'asc' }
                    ],
                    take: 100
                });

                // Lọc lại để đảm bảo chỉ giữ lại sách có chứa keyword
                data = data.filter(book => {
                    const title = (book.ten_sach || '').toLowerCase();
                    const desc = (book.mo_ta || '').toLowerCase();
                    // Lấy tất cả tác giả (quan hệ n-n)
                    const authors = book.sach_tacgia?.map(st => st.tacgia?.ten_tac_gia).filter(Boolean).join(' ') || '';
                    const author = authors.toLowerCase();
                    const publisher = (book.nhaxuatban?.ten_nha_xuat_ban || '').toLowerCase();
                    const brand = (book.thuonghieu?.ten_thuong_hieu || '').toLowerCase();
                    const searchText = `${title} ${desc} ${author} ${publisher} ${brand}`.toLowerCase();

                    // Phải có chứa keyword (cụm từ chính xác hoặc ít nhất một phần từ)
                    if (searchText.includes(keywordLower)) {
                        return true;
                    }
                    // Hoặc có chứa tất cả các từ riêng lẻ
                    return keywords.every(word => {
                        const wordLower = word.toLowerCase();
                        return searchText.includes(wordLower);
                    });
                });
            }
        }

        // Trả về kết quả tìm kiếm (kể cả khi rỗng)
        return res.status(200).json({
            message: (!data || data.length === 0) ? "Không tìm thấy sách phù hợp với từ khóa" : "Tìm kiếm sách thành công",
            success: true,
            data: data || []
        });
    } catch (error) {
        console.error('searchSach error:', error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
};

// Lấy thông tin chi tiết sách theo slug (hoặc ID nếu slug là số)
export const getSachById = async (req, res) => {
    try {
        const { slug } = req.params; // Lấy slug từ URL params

        // Kiểm tra slug có được cung cấp không
        if (!slug) {
            return res.status(400).json({
                message: "Slug không được để trống",
                success: false
            });
        }

        let data = null;
        const includeOptions = {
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
            sach_nhaxuatban: {      // Quan hệ n-n với nhà xuất bản
                include: {
                    nhaxuatban: true
                }
            },
            sach_thuonghieu: {      // Quan hệ n-n với thương hiệu
                include: {
                    thuonghieu: true
                }
            },
            sach_dotuoi: {          // Thông tin độ tuổi (n-n)
                include: {
                    dotuoi: true
                }
            },
            sach_ngonngu: {         // Thông tin ngôn ngữ (n-n)
                include: {
                    ngonngu: true
                }
            },
            sach_danhmuc: {         // Danh mục của sách
                include: {
                    danhmuc: true   // Chi tiết danh mục
                }
            },
            anhsach: {              // Tất cả ảnh của sách
                orderBy: {
                    thu_tu: 'asc'   // Sắp xếp theo thứ tự tăng dần
                }
            }
        };

        // Thử tìm theo slug trước
        try {
            data = await prisma.sach.findUnique({
                where: { slug: slug },
                include: includeOptions
            });
        } catch (slugError) {
            // Nếu lỗi do cột slug chưa tồn tại, sẽ fallback về ID
            if (slugError.message.includes('Unknown column') ||
                slugError.message.includes("doesn't exist") ||
                slugError.message.includes('slug')) {
                // Fallback: nếu slug là số, tìm theo ID
                if (!isNaN(slug) && parseInt(slug) > 0) {
                    const sachId = parseInt(slug);
                    data = await prisma.sach.findUnique({
                        where: { sach_id: sachId },
                        include: includeOptions
                    });
                }
            } else {
                throw slugError;
            }
        }

        // Nếu không tìm thấy theo slug, thử extract ID từ slug (format: ten-sach-123)
        if (!data) {
            const slugParts = slug.split('-');
            const lastPart = slugParts[slugParts.length - 1];

            // Nếu phần cuối là số, có thể là ID
            if (!isNaN(lastPart) && parseInt(lastPart) > 0) {
                const sachId = parseInt(lastPart);
                try {
                    data = await prisma.sach.findUnique({
                        where: { sach_id: sachId },
                        include: includeOptions
                    });
                } catch (idError) {
                    console.error('Error finding by ID:', idError);
                }
            }

            // Nếu vẫn không tìm thấy và slug là số thuần, thử tìm theo ID
            if (!data && !isNaN(slug) && parseInt(slug) > 0) {
                const sachId = parseInt(slug);
                try {
                    data = await prisma.sach.findUnique({
                        where: { sach_id: sachId },
                        include: includeOptions
                    });
                } catch (idError) {
                    console.error('Error finding by ID:', idError);
                }
            }
        }

        // Kiểm tra sách có tồn tại trong DB không
        if (!data) {
            return res.status(404).json({
                message: "Không tìm thấy sách",
                success: false,
                data: null
            });
        }

        // Trả về thông tin sách thành công
        return res.status(200).json({
            message: "Lấy sách thành công",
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

// Tạo sách mới trong hệ thống
export const createSach = async (req, res) => {
    try {
        // Xử lý array từ FormData (multer parse array fields với suffix [])
        // Nếu có field dạng 'field[]', multer sẽ tạo req.body['field[]'] là array
        // Nếu có nhiều field cùng tên, multer sẽ tạo array
        let nha_xuat_ban_id = req.body['nha_xuat_ban_id[]'] || req.body.nha_xuat_ban_id;
        let thuong_hieu_id = req.body['thuong_hieu_id[]'] || req.body.thuong_hieu_id;
        let tac_gia_id = req.body['tac_gia_id[]'] || req.body.tac_gia_id;
        let nha_cung_cap_id = req.body['nha_cung_cap_id[]'] || req.body.nha_cung_cap_id;
        let nguoi_bien_dich_id = req.body['nguoi_bien_dich_id[]'] || req.body.nguoi_bien_dich_id;
        let ngon_ngu_id = req.body['ngon_ngu_id[]'] || req.body.ngon_ngu_id;
        let do_tuoi_id = req.body['do_tuoi_id[]'] || req.body.do_tuoi_id;

        // Lấy tất cả dữ liệu từ request body
        const {
            ten_sach,              // Tên sách (bắt buộc)
            ma_sach,               // Mã sách (bắt buộc, unique)
            mo_ta,                 // Mô tả sách (tùy chọn)
            gia_bia,               // Giá bìa (bắt buộc)
            gia_ban,               // Giá bán (bắt buộc)
            trong_luong,           // Trọng lượng (bắt buộc)
            ngay_xuat_ban,         // Ngày xuất bản (tùy chọn)
            so_trang,              // Số trang (tùy chọn)
            isbn,                  // ISBN (tùy chọn)
            nguoi_dich,            // Người dịch (tùy chọn)
            so_luong,              // Số lượng tồn kho (mặc định 0)
            trang_thai,            // Trạng thái hoạt động (mặc định true)
        } = req.body;

        // Kiểm tra dữ liệu bắt buộc (tên sách và mã sách)
        if (
            !ten_sach ||
            !ten_sach.trim() ||
            !ma_sach ||
            !ma_sach.trim()
        ) {
            return res.status(400).json({
                message: "Thiếu thông tin bắt buộc",
                success: false
            });
        }

        // Loại bỏ khoảng trắng thừa
        const trimmedTenSach = ten_sach.trim();
        const trimmedMaSach = ma_sach.trim();

        // Kiểm tra mã sách có đúng định dạng không (chỉ cho phép chữ cái, số, khoảng trắng, dấu gạch ngang và gạch dưới)
        if (!/^[a-zA-Z0-9\s_-]+$/.test(trimmedMaSach)) {
            return res.status(400).json({
                message: "Mã sách không hợp lệ",
                success: false
            });
        }

        // Kiểm tra giá bìa có đúng định dạng không (phải là số dương)
        if (gia_bia === undefined || gia_bia === null || gia_bia === '') {
            return res.status(400).json({
                message: "Giá bìa không được để trống",
                success: false
            });
        }
        const parsedGiaBia = parseFloat(gia_bia); // Chuyển sang số thực
        if (Number.isNaN(parsedGiaBia)) {
            return res.status(400).json({
                message: "Giá bìa phải là số",
                success: false
            });
        }

        // Kiểm tra giá bán có đúng định dạng không (phải là số dương)
        if (gia_ban === undefined || gia_ban === null || gia_ban === '') {
            return res.status(400).json({
                message: "Giá bán không được để trống",
                success: false
            });
        }
        const parsedGiaBan = parseFloat(gia_ban); // Chuyển sang số thực
        if (Number.isNaN(parsedGiaBan)) {
            return res.status(400).json({
                message: "Giá bán phải là số",
                success: false
            });
        }

        // Kiểm tra trọng lượng có đúng định dạng không (phải là số nguyên dương)
        if (trong_luong === undefined || trong_luong === null || trong_luong === '') {
            return res.status(400).json({
                message: "Trong lượng không được để trống",
                success: false
            });
        }
        const parsedTrongLuong = parseInt(trong_luong, 10); // Chuyển sang số nguyên
        if (Number.isNaN(parsedTrongLuong)) {
            return res.status(400).json({
                message: "Trong lượng phải là số",
                success: false
            });
        }

        // Kiểm tra mã sách đã tồn tại chưa (mã sách phải unique)
        const existingSach = await prisma.sach.findUnique({
            where: { ma_sach: trimmedMaSach }
        });

        if (existingSach) {
            return res.status(400).json({
                message: "Mã sách đã tồn tại",
                success: false
            });
        }

        // Xử lý ảnh bìa (nếu có upload file)
        let anh_bia_url = null; // Mặc định không có ảnh
        if (req.file) {
            // Lưu đường dẫn ảnh vào thư mục uploads/images
            anh_bia_url = `/uploads/images/${req.file.filename}`;
        }

        // Xử lý ngày xuất bản (hỗ trợ cả timestamp và string date từ frontend)
        let ngayXuatBanDate = null;
        if (ngay_xuat_ban) {
            // Nếu là timestamp (số), chuyển sang Date object
            if (!isNaN(ngay_xuat_ban)) {
                ngayXuatBanDate = new Date(parseInt(ngay_xuat_ban));
            } else {
                // Nếu là string date, chuyển trực tiếp
                ngayXuatBanDate = new Date(ngay_xuat_ban);
            }
            // Kiểm tra date hợp lệ (nếu không hợp lệ thì set null)
            if (isNaN(ngayXuatBanDate.getTime())) {
                ngayXuatBanDate = null;
            }
        }

        // Xử lý trạng thái (có thể nhận string "true"/"false" từ form hoặc boolean)
        let trangThaiValue = true; // Mặc định là true (hoạt động)
        if (trang_thai !== undefined && trang_thai !== null && trang_thai !== '') {
            if (typeof trang_thai === 'string') {
                // Nếu là string, kiểm tra giá trị
                trangThaiValue = trang_thai === 'true' || trang_thai === '1';
            } else {
                // Nếu là boolean, chuyển trực tiếp
                trangThaiValue = Boolean(trang_thai);
            }
        }

        // Xử lý các ID cho quan hệ n-n (có thể là số đơn hoặc array)
        // Tác giả
        let tacGiaIds = [];
        if (tac_gia_id !== undefined && tac_gia_id !== null) {
            if (Array.isArray(tac_gia_id)) {
                tacGiaIds = tac_gia_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(tac_gia_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    tacGiaIds = [id];
                }
            }
        }
        if (tacGiaIds.length === 0) {
            return res.status(400).json({
                message: "Phải có ít nhất một tác giả",
                success: false
            });
        }

        // Nhà xuất bản (n-n)
        let nhaXuatBanIds = [];
        if (nha_xuat_ban_id !== undefined && nha_xuat_ban_id !== null) {
            if (Array.isArray(nha_xuat_ban_id)) {
                nhaXuatBanIds = nha_xuat_ban_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nha_xuat_ban_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nhaXuatBanIds = [id];
                }
            }
        }
        if (nhaXuatBanIds.length === 0) {
            return res.status(400).json({
                message: "Phải có ít nhất một nhà xuất bản",
                success: false
            });
        }

        // Thương hiệu (n-n)
        let thuongHieuIds = [];
        if (thuong_hieu_id !== undefined && thuong_hieu_id !== null) {
            if (Array.isArray(thuong_hieu_id)) {
                thuongHieuIds = thuong_hieu_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(thuong_hieu_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    thuongHieuIds = [id];
                }
            }
        }
        if (thuongHieuIds.length === 0) {
            return res.status(400).json({
                message: "Phải có ít nhất một thương hiệu",
                success: false
            });
        }

        // Nhà cung cấp
        let nhaCungCapIds = [];
        if (nha_cung_cap_id !== undefined && nha_cung_cap_id !== null) {
            if (Array.isArray(nha_cung_cap_id)) {
                nhaCungCapIds = nha_cung_cap_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nha_cung_cap_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nhaCungCapIds = [id];
                }
            }
        }
        if (nhaCungCapIds.length === 0) {
            return res.status(400).json({
                message: "Phải có ít nhất một nhà cung cấp",
                success: false
            });
        }

        // Độ tuổi (n-n, bắt buộc)
        let doTuoiIds = [];
        if (do_tuoi_id !== undefined && do_tuoi_id !== null) {
            if (Array.isArray(do_tuoi_id)) {
                doTuoiIds = do_tuoi_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(do_tuoi_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    doTuoiIds = [id];
                }
            }
        }
        if (doTuoiIds.length === 0) {
            return res.status(400).json({
                message: "Phải có ít nhất một độ tuổi",
                success: false
            });
        }

        // Ngôn ngữ (n-n, optional)
        let ngonNguIds = [];
        if (ngon_ngu_id !== undefined && ngon_ngu_id !== null && ngon_ngu_id !== '') {
            if (Array.isArray(ngon_ngu_id)) {
                ngonNguIds = ngon_ngu_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(ngon_ngu_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    ngonNguIds = [id];
                }
            }
        }

        // Người biên dịch (optional)
        let nguoiBienDichIds = [];
        if (nguoi_bien_dich_id !== undefined && nguoi_bien_dich_id !== null) {
            if (Array.isArray(nguoi_bien_dich_id)) {
                nguoiBienDichIds = nguoi_bien_dich_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nguoi_bien_dich_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nguoiBienDichIds = [id];
                }
            }
        }

        // Xử lý số lượng tồn kho (mặc định là 0 nếu không có)
        let parsedSoLuong = 0;
        if (so_luong !== undefined && so_luong !== null && so_luong !== '') {
            const parsed = parseInt(so_luong, 10);
            parsedSoLuong = Number.isNaN(parsed) ? 0 : parsed; // Nếu không phải số thì mặc định 0
        }

        // Tạo slug tự động từ tên sách
        const baseSlug = createSlug(trimmedTenSach);
        const uniqueSlug = await generateUniqueSlug(baseSlug);

        // Tạo sách mới trong database (không bao gồm quan hệ n-n ở đây)
        const data = await prisma.sach.create({
            data: {
                ten_sach: trimmedTenSach,
                ma_sach: trimmedMaSach,
                slug: uniqueSlug,
                mo_ta: mo_ta || null,
                gia_bia: parsedGiaBia,
                gia_ban: parsedGiaBan,
                anh_bia_url,
                trong_luong: parsedTrongLuong,
                ngay_xuat_ban: ngayXuatBanDate,
                so_trang: so_trang ? parseInt(so_trang, 10) : null,
                isbn: isbn || null,
                nguoi_dich: nguoi_dich || null,
                so_luong: parsedSoLuong,
                trang_thai: trangThaiValue,
                // Tạo quan hệ n-n với tác giả
                sach_tacgia: {
                    create: tacGiaIds.map((id, index) => ({
                        tac_gia_id: id,
                        vi_tri: index === 0 ? 'Chính' : 'Đồng tác giả',
                    }))
                },
                // Tạo quan hệ n-n với nhà xuất bản
                sach_nhaxuatban: {
                    create: nhaXuatBanIds.map((id, index) => ({
                        nha_xuat_ban_id: id,
                        vai_tro: index === 0 ? 'Nhà xuất bản chính' : 'Nhà xuất bản phụ',
                    }))
                },
                // Tạo quan hệ n-n với thương hiệu
                sach_thuonghieu: {
                    create: thuongHieuIds.map((id, index) => ({
                        thuong_hieu_id: id,
                        vai_tro: index === 0 ? 'Thương hiệu chính' : 'Thương hiệu phụ',
                    }))
                },
                // Tạo quan hệ n-n với nhà cung cấp
                sach_nhacungcap: {
                    create: nhaCungCapIds.map(id => ({
                        nha_cung_cap_id: id,
                        ngay_nhap: new Date(),
                    }))
                },
                // Tạo quan hệ n-n với người biên dịch (nếu có)
                ...(nguoiBienDichIds.length > 0 && {
                    sach_nguoibiendich: {
                        create: nguoiBienDichIds.map((id, index) => ({
                            nguoi_bien_dich_id: id,
                            vai_tro: index === 0 ? 'Dịch giả chính' : 'Đồng dịch giả',
                        }))
                    }
                })
            },
            include: {
                sach_tacgia: {
                    include: {
                        tacgia: true
                    }
                },
                sach_nhacungcap: {
                    include: {
                        nhacungcap: true
                    }
                },
                sach_nguoibiendich: {
                    include: {
                        nguoibiendich: true
                    }
                },
                sach_nhaxuatban: {
                    include: {
                        nhaxuatban: true
                    }
                },
                sach_thuonghieu: {
                    include: {
                        thuonghieu: true
                    }
                },
                sach_dotuoi: {
                    include: {
                        dotuoi: true
                    }
                },
                sach_ngonngu: {
                    include: {
                        ngonngu: true
                    }
                },
                sach_danhmuc: {
                    include: {
                        danhmuc: true
                    }
                },
                anhsach: {
                    orderBy: {
                        thu_tu: 'asc'
                    }
                }
            }
        });

        // ============================================================
        // GỬI EMAIL THÔNG BÁO SÁCH MỚI ĐẾN TẤT CẢ NGƯỜI ĐĂNG KÝ NHẬN TIN
        // ============================================================
        // Khi admin thêm sách mới, hệ thống sẽ tự động gửi email thông báo
        // đến tất cả các tài khoản đã đăng ký nhận tin (trang_thai = true)
        // Email được gửi bất đồng bộ để không làm chậm response
        // Gọi hàm gửi email (bất đồng bộ, không chờ kết quả để không làm chậm response)
        sendNewBookNotificationToSubscribers(data)
            .catch((emailError) => {
                // Log lỗi nhưng không ảnh hưởng đến việc tạo sách
                console.error("Lỗi khi gửi email thông báo sách mới:", emailError);
            });

        // Trả về kết quả thành công
        return res.status(200).json({
            message: "Tạo sách thành công",
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error creating sach:', error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined // Chỉ hiển thị stack trace trong dev
        });
    }
}

// Cập nhật thông tin sách
export const updateSach = async (req, res) => {
    try {
        const { id } = req.params; // Lấy ID sách từ URL params

        // Xử lý array từ FormData (multer parse array fields với suffix [])
        let nha_xuat_ban_id = req.body['nha_xuat_ban_id[]'] !== undefined ? req.body['nha_xuat_ban_id[]'] : req.body.nha_xuat_ban_id;
        let thuong_hieu_id = req.body['thuong_hieu_id[]'] !== undefined ? req.body['thuong_hieu_id[]'] : req.body.thuong_hieu_id;
        let tac_gia_id = req.body['tac_gia_id[]'] !== undefined ? req.body['tac_gia_id[]'] : req.body.tac_gia_id;
        let nha_cung_cap_id = req.body['nha_cung_cap_id[]'] !== undefined ? req.body['nha_cung_cap_id[]'] : req.body.nha_cung_cap_id;
        let nguoi_bien_dich_id = req.body['nguoi_bien_dich_id[]'] !== undefined ? req.body['nguoi_bien_dich_id[]'] : req.body.nguoi_bien_dich_id;
        let ngon_ngu_id = req.body['ngon_ngu_id[]'] !== undefined ? req.body['ngon_ngu_id[]'] : req.body.ngon_ngu_id;
        let do_tuoi_id = req.body['do_tuoi_id[]'] !== undefined ? req.body['do_tuoi_id[]'] : req.body.do_tuoi_id;

        // Lấy tất cả dữ liệu từ request body (có thể cập nhật một phần)
        const {
            ten_sach,              // Tên sách
            ma_sach,               // Mã sách
            mo_ta,                 // Mô tả
            gia_bia,               // Giá bìa
            gia_ban,               // Giá bán
            trong_luong,           // Trọng lượng
            ngay_xuat_ban,         // Ngày xuất bản
            so_trang,              // Số trang
            isbn,                  // ISBN
            nguoi_dich,            // Người dịch
            so_luong,              // Số lượng
            trang_thai,            // Trạng thái
        } = req.body;

        // Kiểm tra ID có hợp lệ không
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false
            });
        }

        // Kiểm tra dữ liệu bắt buộc (tên sách và mã sách)
        if (!ten_sach || !ten_sach.trim() || !ma_sach || !ma_sach.trim()) {
            return res.status(400).json({
                message: "Thiếu thông tin bắt buộc",
                success: false
            });
        }

        // Loại bỏ khoảng trắng thừa
        const trimmedTenSach = ten_sach.trim();
        const trimmedMaSach = ma_sach.trim();

        // Kiểm tra trọng lượng có đúng định dạng không (nếu có)
        if (trong_luong !== undefined && trong_luong !== null && trong_luong !== '' && isNaN(trong_luong)) {
            return res.status(400).json({
                message: "Trong lượng phải là số",
                success: false
            });
        }

        // Kiểm tra số trang có đúng định dạng không (nếu có)
        if (so_trang && isNaN(so_trang)) {
            return res.status(400).json({
                message: "Số trang phải là số",
                success: false
            });
        }

        // Kiểm tra ISBN có đúng định dạng không (chỉ cho phép chữ cái, số, khoảng trắng và dấu gạch ngang)
        if (isbn && !/^[a-zA-Z0-9\s-]+$/.test(isbn)) {
            return res.status(400).json({
                message: "ISBN phải chỉ chứa chữ cái, số và khoảng trắng",
                success: false
            });
        }

        // Kiểm tra sách có tồn tại không
        const existing = await prisma.sach.findUnique({
            where: { sach_id: parseInt(id) }
        });
        if (!existing) {
            return res.status(404).json({
                message: "Không tìm thấy sách",
                success: false
            });
        }

        // Xử lý ngày xuất bản (hỗ trợ cả timestamp và string date)
        let ngayXuatBanDate = existing.ngay_xuat_ban; // Giữ ngày cũ nếu không có giá trị mới
        if (ngay_xuat_ban) {
            // Nếu là timestamp (số), chuyển sang Date object
            if (!isNaN(ngay_xuat_ban)) {
                ngayXuatBanDate = new Date(parseInt(ngay_xuat_ban));
            } else {
                // Nếu là string date, chuyển trực tiếp
                ngayXuatBanDate = new Date(ngay_xuat_ban);
            }
            // Kiểm tra date hợp lệ (nếu không hợp lệ thì giữ ngày cũ)
            if (isNaN(ngayXuatBanDate.getTime())) {
                ngayXuatBanDate = existing.ngay_xuat_ban; // Giữ ngày cũ nếu không hợp lệ
            }
        }

        // Kiểm tra mã sách có trùng với sách khác không (nếu mã sách thay đổi)
        if (trimmedMaSach !== existing.ma_sach) {
            const duplicateMa = await prisma.sach.findFirst({
                where: {
                    ma_sach: trimmedMaSach, // Tìm sách có mã sách mới
                    NOT: {
                        sach_id: existing.sach_id // Loại trừ sách hiện tại
                    }
                },
            });
            if (duplicateMa) {
                return res.status(400).json({
                    message: "Mã sách đã tồn tại",
                    success: false
                });
            }
        }

        // Xử lý trạng thái (có thể nhận string "true"/"false" từ form hoặc boolean)
        let trangThaiValue = existing.trang_thai; // Giữ giá trị cũ nếu không có giá trị mới
        if (trang_thai !== undefined && trang_thai !== null && trang_thai !== '') {
            if (typeof trang_thai === 'string') {
                // Nếu là string, kiểm tra giá trị
                trangThaiValue = trang_thai === 'true' || trang_thai === '1';
            } else {
                // Nếu là boolean, chuyển trực tiếp
                trangThaiValue = Boolean(trang_thai);
            }
        }


        // Xử lý quan hệ n-n: Tác giả (chỉ cập nhật nếu có gửi lên)
        let tacGiaIds = null; // null = không cập nhật, array = cập nhật
        if (tac_gia_id !== undefined) {
            if (Array.isArray(tac_gia_id)) {
                tacGiaIds = tac_gia_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(tac_gia_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    tacGiaIds = [id];
                }
            }
            if (tacGiaIds && tacGiaIds.length === 0) {
                return res.status(400).json({
                    message: "Phải có ít nhất một tác giả hợp lệ",
                    success: false
                });
            }
        }

        // Xử lý quan hệ n-n: Nhà xuất bản (chỉ cập nhật nếu có gửi lên)
        let nhaXuatBanIds = null; // null = không cập nhật, array = cập nhật
        if (nha_xuat_ban_id !== undefined) {
            if (Array.isArray(nha_xuat_ban_id)) {
                nhaXuatBanIds = nha_xuat_ban_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nha_xuat_ban_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nhaXuatBanIds = [id];
                }
            }
            if (nhaXuatBanIds && nhaXuatBanIds.length === 0) {
                return res.status(400).json({
                    message: "Phải có ít nhất một nhà xuất bản hợp lệ",
                    success: false
                });
            }
        }

        // Xử lý quan hệ n-n: Thương hiệu (chỉ cập nhật nếu có gửi lên)
        let thuongHieuIds = null; // null = không cập nhật, array = cập nhật
        if (thuong_hieu_id !== undefined) {
            if (Array.isArray(thuong_hieu_id)) {
                thuongHieuIds = thuong_hieu_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(thuong_hieu_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    thuongHieuIds = [id];
                }
            }
            if (thuongHieuIds && thuongHieuIds.length === 0) {
                return res.status(400).json({
                    message: "Phải có ít nhất một thương hiệu hợp lệ",
                    success: false
                });
            }
        }

        // Xử lý quan hệ n-n: Nhà cung cấp (chỉ cập nhật nếu có gửi lên)
        let nhaCungCapIds = null; // null = không cập nhật, array = cập nhật
        if (nha_cung_cap_id !== undefined) {
            if (Array.isArray(nha_cung_cap_id)) {
                nhaCungCapIds = nha_cung_cap_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nha_cung_cap_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nhaCungCapIds = [id];
                }
            }
            if (nhaCungCapIds && nhaCungCapIds.length === 0) {
                return res.status(400).json({
                    message: "Phải có ít nhất một nhà cung cấp hợp lệ",
                    success: false
                });
            }
        }

        // Xử lý quan hệ n-n: Người biên dịch (chỉ cập nhật nếu có gửi lên, có thể rỗng)
        let nguoiBienDichIds = null; // null = không cập nhật, array = cập nhật (có thể rỗng)
        if (nguoi_bien_dich_id !== undefined) {
            if (nguoi_bien_dich_id === null || nguoi_bien_dich_id === '') {
                nguoiBienDichIds = []; // Xóa tất cả người biên dịch
            } else if (Array.isArray(nguoi_bien_dich_id)) {
                nguoiBienDichIds = nguoi_bien_dich_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(nguoi_bien_dich_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    nguoiBienDichIds = [id];
                }
            }
        }

        // Xử lý quan hệ n-n: Độ tuổi (chỉ cập nhật nếu có gửi lên)
        let doTuoiIds = null; // null = không cập nhật, array = cập nhật
        if (do_tuoi_id !== undefined) {
            if (Array.isArray(do_tuoi_id)) {
                doTuoiIds = do_tuoi_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(do_tuoi_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    doTuoiIds = [id];
                }
            }
            if (doTuoiIds && doTuoiIds.length === 0) {
                return res.status(400).json({
                    message: "Phải có ít nhất một độ tuổi hợp lệ",
                    success: false
                });
            }
        }

        // Xử lý quan hệ n-n: Ngôn ngữ (chỉ cập nhật nếu có gửi lên, có thể rỗng)
        let ngonNguIds = null; // null = không cập nhật, array = cập nhật (có thể rỗng)
        if (ngon_ngu_id !== undefined) {
            if (ngon_ngu_id === null || ngon_ngu_id === '') {
                ngonNguIds = []; // Xóa tất cả ngôn ngữ
            } else if (Array.isArray(ngon_ngu_id)) {
                ngonNguIds = ngon_ngu_id.map(id => parseInt(id, 10)).filter(id => !Number.isNaN(id) && id > 0);
            } else {
                const id = parseInt(ngon_ngu_id, 10);
                if (!Number.isNaN(id) && id > 0) {
                    ngonNguIds = [id];
                }
            }
        }

        // Xử lý ảnh bìa (nếu có upload file mới thì cập nhật, không thì giữ ảnh cũ)
        let anh_bia_url = existing.anh_bia_url; // Giữ ảnh cũ nếu không upload ảnh mới
        if (req.file) {
            // Lưu đường dẫn ảnh mới vào thư mục uploads/images
            anh_bia_url = `/uploads/images/${req.file.filename}`;
        }

        // Chuẩn bị dữ liệu cập nhật - kiểm tra và parse các giá trị số
        // Giá bìa (nếu có thì cập nhật, không thì giữ giá trị cũ)
        let parsedGiaBia = existing.gia_bia; // Giữ giá bìa cũ
        if (gia_bia !== undefined && gia_bia !== null && gia_bia !== '') {
            parsedGiaBia = parseFloat(gia_bia); // Chuyển sang số thực
            if (Number.isNaN(parsedGiaBia)) {
                return res.status(400).json({
                    message: "Giá bìa phải là số",
                    success: false
                });
            }
        }
        // Giá bán (nếu có thì cập nhật, không thì giữ giá trị cũ)
        let parsedGiaBan = existing.gia_ban; // Giữ giá bán cũ
        if (gia_ban !== undefined && gia_ban !== null && gia_ban !== '') {
            parsedGiaBan = parseFloat(gia_ban); // Chuyển sang số thực
            if (Number.isNaN(parsedGiaBan)) {
                return res.status(400).json({
                    message: "Giá bán phải là số",
                    success: false
                });
            }
        }
        // Trọng lượng (nếu có thì cập nhật, không thì giữ giá trị cũ)
        let parsedTrongLuong = existing.trong_luong; // Giữ trọng lượng cũ
        if (trong_luong !== undefined && trong_luong !== null && trong_luong !== '') {
            parsedTrongLuong = parseInt(trong_luong, 10); // Chuyển sang số nguyên
            if (Number.isNaN(parsedTrongLuong)) {
                return res.status(400).json({
                    message: "Trong lượng phải là số",
                    success: false
                });
            }
        }
        // Số trang (nếu có thì cập nhật, không thì giữ giá trị cũ)
        let parsedSoTrang = existing.so_trang; // Giữ số trang cũ
        if (so_trang !== undefined && so_trang !== null && so_trang !== '') {
            parsedSoTrang = parseInt(so_trang, 10); // Chuyển sang số nguyên
            if (Number.isNaN(parsedSoTrang)) {
                return res.status(400).json({
                    message: "Số trang phải là số",
                    success: false
                });
            }
        }

        // Xử lý số lượng tồn kho (nếu có thì cập nhật, không thì giữ giá trị cũ)
        let parsedSoLuong = existing.so_luong ?? 0; // Giữ số lượng cũ (mặc định 0 nếu null)
        if (so_luong !== undefined && so_luong !== null && so_luong !== '') {
            const parsed = parseInt(so_luong, 10); // Chuyển sang số nguyên
            if (Number.isNaN(parsed)) {
                return res.status(400).json({
                    message: "Số lượng phải là số",
                    success: false
                });
            }
            parsedSoLuong = parsed;
        }

        // Tạo slug tự động nếu tên sách thay đổi hoặc chưa có slug
        let slug = existing.slug;
        if (trimmedTenSach !== existing.ten_sach || !slug) {
            const baseSlug = createSlug(trimmedTenSach);
            slug = await generateUniqueSlug(baseSlug, parseInt(id));
        }

        // Xây dựng object dữ liệu cập nhật (không bao gồm quan hệ n-n)
        const updateData = {
            ten_sach: trimmedTenSach,                                                      // Tên sách (đã trim)
            ma_sach: trimmedMaSach,                                                        // Mã sách (đã trim)
            slug: slug,                                                                    // Slug (tự động tạo)
            mo_ta: mo_ta !== undefined && mo_ta !== '' ? mo_ta.trim() : null,             // Mô tả (trim hoặc null)
            gia_bia: parsedGiaBia,                                                         // Giá bìa
            gia_ban: parsedGiaBan,                                                         // Giá bán
            trong_luong: parsedTrongLuong,                                                 // Trọng lượng
            ngay_xuat_ban: ngayXuatBanDate,                                                // Ngày xuất bản
            so_trang: parsedSoTrang,                                                       // Số trang
            isbn: isbn ? isbn.trim() : null,                                               // ISBN (trim hoặc null)
            nguoi_dich: nguoi_dich !== undefined && nguoi_dich !== '' ? nguoi_dich.trim() : null, // Người dịch (trim hoặc null)
            so_luong: parsedSoLuong,                                                       // Số lượng
            trang_thai: trangThaiValue,                                                    // Trạng thái
            anh_bia_url: anh_bia_url,                                                      // URL ảnh bìa
            ngay_cap_nhat: new Date()                                                      // Cập nhật ngày cập nhật tự động
        };

        // Cập nhật sách trong database
        let data = await prisma.sach.update({
            where: { sach_id: parseInt(id) },
            data: updateData
        });

        // Cập nhật quan hệ n-n: Tác giả
        if (tacGiaIds !== null) {
            // Xóa tất cả quan hệ tác giả cũ
            await prisma.sach_tacgia.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ tác giả mới
            if (tacGiaIds.length > 0) {
                await prisma.sach_tacgia.createMany({
                    data: tacGiaIds.map((tgId, index) => ({
                        sach_id: parseInt(id),
                        tac_gia_id: tgId,
                        vi_tri: index === 0 ? 'Chính' : 'Đồng tác giả',
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Nhà xuất bản
        if (nhaXuatBanIds !== null) {
            // Xóa tất cả quan hệ nhà xuất bản cũ
            await prisma.sach_nhaxuatban.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ nhà xuất bản mới
            if (nhaXuatBanIds.length > 0) {
                await prisma.sach_nhaxuatban.createMany({
                    data: nhaXuatBanIds.map((nxbId, index) => ({
                        sach_id: parseInt(id),
                        nha_xuat_ban_id: nxbId,
                        vai_tro: index === 0 ? 'Nhà xuất bản chính' : 'Nhà xuất bản phụ',
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Thương hiệu
        if (thuongHieuIds !== null) {
            // Xóa tất cả quan hệ thương hiệu cũ
            await prisma.sach_thuonghieu.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ thương hiệu mới
            if (thuongHieuIds.length > 0) {
                await prisma.sach_thuonghieu.createMany({
                    data: thuongHieuIds.map((thId, index) => ({
                        sach_id: parseInt(id),
                        thuong_hieu_id: thId,
                        vai_tro: index === 0 ? 'Thương hiệu chính' : 'Thương hiệu phụ',
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Độ tuổi
        if (doTuoiIds !== null) {
            // Xóa tất cả quan hệ độ tuổi cũ
            await prisma.sach_dotuoi.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ độ tuổi mới
            if (doTuoiIds.length > 0) {
                await prisma.sach_dotuoi.createMany({
                    data: doTuoiIds.map((dtId, index) => ({
                        sach_id: parseInt(id),
                        do_tuoi_id: dtId,
                        vai_tro: index === 0 ? 'Độ tuổi chính' : 'Độ tuổi phụ',
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Ngôn ngữ
        if (ngonNguIds !== null) {
            // Xóa tất cả quan hệ ngôn ngữ cũ
            await prisma.sach_ngonngu.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ ngôn ngữ mới (nếu có)
            if (ngonNguIds.length > 0) {
                await prisma.sach_ngonngu.createMany({
                    data: ngonNguIds.map((nnId, index) => ({
                        sach_id: parseInt(id),
                        ngon_ngu_id: nnId,
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Nhà cung cấp
        if (nhaCungCapIds !== null) {
            // Xóa tất cả quan hệ nhà cung cấp cũ
            await prisma.sach_nhacungcap.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ nhà cung cấp mới
            if (nhaCungCapIds.length > 0) {
                await prisma.sach_nhacungcap.createMany({
                    data: nhaCungCapIds.map(nccId => ({
                        sach_id: parseInt(id),
                        nha_cung_cap_id: nccId,
                        ngay_nhap: new Date(),
                    }))
                });
            }
        }

        // Cập nhật quan hệ n-n: Người biên dịch
        if (nguoiBienDichIds !== null) {
            // Xóa tất cả quan hệ người biên dịch cũ
            await prisma.sach_nguoibiendich.deleteMany({
                where: { sach_id: parseInt(id) }
            });
            // Tạo quan hệ người biên dịch mới (nếu có)
            if (nguoiBienDichIds.length > 0) {
                await prisma.sach_nguoibiendich.createMany({
                    data: nguoiBienDichIds.map((nbdId, index) => ({
                        sach_id: parseInt(id),
                        nguoi_bien_dich_id: nbdId,
                        vai_tro: index === 0 ? 'Dịch giả chính' : 'Đồng dịch giả',
                    }))
                });
            }
        }

        // Lấy lại dữ liệu đầy đủ với các quan hệ n-n
        data = await prisma.sach.findUnique({
            where: { sach_id: parseInt(id) },
            include: {
                sach_tacgia: {
                    include: {
                        tacgia: true
                    }
                },
                sach_nhacungcap: {
                    include: {
                        nhacungcap: true
                    }
                },
                sach_nguoibiendich: {
                    include: {
                        nguoibiendich: true
                    }
                },
                sach_nhaxuatban: {
                    include: {
                        nhaxuatban: true
                    }
                },
                sach_thuonghieu: {
                    include: {
                        thuonghieu: true
                    }
                },
                sach_dotuoi: {
                    include: {
                        dotuoi: true
                    }
                },
                sach_ngonngu: {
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
        });

        // Trả về kết quả thành công
        return res.status(200).json({
            message: "Cập nhật sách thành công",
            success: true,
            data: data
        });
    } catch (error) {
        console.error('Error updating sach:', error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined // Chỉ hiển thị stack trace trong dev
        });
    }
}

// Lấy danh sách sách đã được đặt (có trong đơn hàng)
export const getSachDaDat = async (req, res) => {
    try {
        // Lấy danh sách sách_id từ bảng chitietdonhang
        const chiTietDonHangList = await prisma.chitietdonhang.findMany({
            select: {
                sach_id: true
            }
        });

        // Nếu không có sách nào được đặt
        if (!chiTietDonHangList || chiTietDonHangList.length === 0) {
            return res.status(200).json({
                message: "Hiện tại không có sách nào đã được đặt trong hệ thống",
                success: true,
                data: []
            });
        }

        // Lấy danh sách sach_id duy nhất (loại bỏ null/undefined và trùng lặp)
        const uniqueSachIds = [...new Set(
            chiTietDonHangList
                .map(item => item.sach_id)
                .filter(id => id !== null && id !== undefined && !isNaN(id))
        )];

        if (uniqueSachIds.length === 0) {
            return res.status(200).json({
                message: "Không tìm thấy sách hợp lệ trong đơn hàng",
                success: true,
                data: []
            });
        }

        // Query lấy tất cả sách đã được đặt kèm thông tin liên quan
        const data = await prisma.sach.findMany({
            where: {
                sach_id: {
                    in: uniqueSachIds
                }
            },
            include: {
                sach_tacgia: {
                    include: {
                        tacgia: true
                    }
                },
                sach_nhacungcap: {
                    include: {
                        nhacungcap: true
                    }
                },
                sach_nguoibiendich: {
                    include: {
                        nguoibiendich: true
                    }
                },
                nhaxuatban: true,
                thuonghieu: true,
                ngonngu: true,
                dotuoi: true,
                sach_danhmuc: {
                    include: {
                        danhmuc: true
                    }
                },
                anhsach: {
                    orderBy: {
                        thu_tu: 'asc'
                    },
                    take: 1
                }
            },
            orderBy: {
                ten_sach: 'asc'
            }
        });

        // Trả về danh sách sách đã được đặt thành công
        return res.status(200).json({
            message: data.length === 0 ? "Không có sách nào đã được đặt" : "Lấy danh sách sách đã được đặt thành công",
            success: true,
            data: data
        });
    } catch (error) {
        // Xử lý lỗi server
        console.error('Error in getSachDaDat:', error);
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}

// Xóa sách khỏi hệ thống
export const deleteSach = async (req, res) => {
    try {
        const { id } = req.params; // Lấy ID sách từ URL params

        // Kiểm tra ID có hợp lệ không
        if (!id || isNaN(id)) {
            return res.status(400).json({
                message: "ID không được để trống và phải là số",
                success: false
            });
        }

        // Kiểm tra sách có tồn tại không (trước khi xóa)
        const existing = await prisma.sach.findUnique({
            where: { sach_id: parseInt(id) }
        });

        if (!existing) {
            return res.status(404).json({
                message: "Không tìm thấy sách",
                success: false
            });
        }

        // Kiểm tra xem sách có trong đơn hàng không
        const donHangCount = await prisma.chitietdonhang.count({
            where: { sach_id: parseInt(id) }
        });

        if (donHangCount > 0) {
            return res.status(400).json({
                message: `Không thể xóa sách này vì đang có ${donHangCount} đơn hàng liên quan. Vui lòng xử lý các đơn hàng trước khi xóa sách.`,
                success: false
            });
        }

        // Xóa sách trong database (sẽ tự động xóa các dữ liệu liên quan do cascade delete)
        const data = await prisma.sach.delete({
            where: { sach_id: parseInt(id) } // Tìm sách theo ID để xóa
        });

        // Trả về kết quả thành công
        return res.status(200).json({
            message: "Xóa sách thành công",
            success: true,
            data: data
        });
    } catch (error) {
        // Xử lý lỗi foreign key constraint (sách đang có trong đơn hàng)
        if (error.code === 'P2003') {
            return res.status(400).json({
                message: "Không thể xóa sách này vì đang có trong đơn hàng. Vui lòng xử lý đơn hàng trước khi xóa sách.",
                success: false,
                error: error.message
            });
        }

        // Xử lý lỗi server khác
        return res.status(500).json({
            message: "Lỗi server",
            success: false,
            error: error.message
        });
    }
}