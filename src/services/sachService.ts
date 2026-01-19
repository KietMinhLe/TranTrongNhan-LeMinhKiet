import apiClient from '../lib/api';

// ==================== QUẢN LÝ SÁCH ====================

export interface Sach {
  sach_id: number;
  ma_sach: string;
  ten_sach: string;
  slug?: string;
  mo_ta?: string;
  gia_bia: number;
  gia_ban: number;
  anh_bia_url?: string;
  trong_luong: number;
  ngay_xuat_ban?: string;
  so_trang?: number;
  isbn?: string;
  nguoi_dich?: string;
  trang_thai?: boolean;
  sl_da_ban?: number;
  so_luong?: number; 
  ngay_tao?: string;
  ngay_cap_nhat?: string;
  // Quan hệ n-n với tác giả
  sach_tacgia?: Array<{
    sach_tac_gia_id: number;
    sach_id: number;
    tac_gia_id: number;
    vi_tri?: string;
    ghi_chu?: string;
    tacgia: {
      tac_gia_id: number;
      ten_tac_gia: string;
      tieu_su?: string;
    };
  }>;
  // Quan hệ n-n với nhà cung cấp
  sach_nhacungcap?: Array<{
    sach_nha_cung_cap_id: number;
    sach_id: number;
    nha_cung_cap_id: number;
    gia_nhap?: number;
    ngay_nhap?: string;
    ghi_chu?: string;
    nhacungcap: {
      nha_cung_cap_id: number;
      ten_nha_cung_cap: string;
      email: string;
      dia_chi?: string;
      sdt?: string;
    };
  }>;
  // Quan hệ n-n với người biên dịch
  sach_nguoibiendich?: Array<{
    sach_nguoi_bien_dich_id: number;
    sach_id: number;
    nguoi_bien_dich_id: number;
    vai_tro?: string;
    ghi_chu?: string;
    nguoibiendich: {
      nguoi_bien_dich_id: number;
      ten_nguoi_bien_dich: string;
      email?: string;
      ngay_tao?: string;
      ngay_cap_nhat?: string;
    };
  }>;
  // Quan hệ n-n với nhà xuất bản
  sach_nhaxuatban?: Array<{
    sach_nha_xuat_ban_id: number;
    sach_id: number;
    nha_xuat_ban_id: number;
    vai_tro?: string;
    ghi_chu?: string;
    nhaxuatban: {
      nha_xuat_ban_id: number;
      ten_nha_xuat_ban: string;
      email?: string;
      ngay_tao?: string;
      ngay_cap_nhat?: string;
    };
  }>;
  // Quan hệ n-n với thương hiệu
  sach_thuonghieu?: Array<{
    sach_thuong_hieu_id: number;
    sach_id: number;
    thuong_hieu_id: number;
    vai_tro?: string;
    ghi_chu?: string;
    thuonghieu: {
      thuong_hieu_id: number;
      ten_thuong_hieu: string;
    };
  }>;
  // Quan hệ n-n với độ tuổi
  sach_dotuoi?: Array<{
    sach_do_tuoi_id: number;
    sach_id: number;
    do_tuoi_id: number;
    vai_tro?: string;
    ghi_chu?: string;
    dotuoi: {
      do_tuoi_id: number;
      ten_do_tuoi: string;
      mo_ta?: string;
    };
  }>;
  // Quan hệ n-n với ngôn ngữ
  sach_ngonngu?: Array<{
    sach_ngon_ngu_id: number;
    sach_id: number;
    ngon_ngu_id: number;
    ghi_chu?: string;
    ngonngu: {
      ngon_ngu_id: number;
      ten_ngon_ngu: string;
      ma_ngon_ngu?: string;
    };
  }>;
  sach_danhmuc?: Array<{
    danhmuc: {
      danh_muc_id: number;
      ten_danh_muc: string;
    };
  }>;
  anhsach?: Array<{
    anh_sach_id: number;
    sach_id: number;
    url: string;
    loai?: string;
    thu_tu?: number;
    mo_ta?: string;
    ngay_tao?: string;
  }>;
}

export interface CreateSachRequest {
  ten_sach: string;
  ma_sach: string;
  mo_ta?: string;
  gia_bia: number;
  gia_ban: number;
  trong_luong: number;
  ngay_xuat_ban?: string;
  so_trang?: number;
  isbn?: string;
  nguoi_dich?: string;
  so_luong?: number;
  trang_thai?: boolean;
  // Quan hệ n-n - có thể là số hoặc mảng
  tac_gia_id: number | number[];
  nha_cung_cap_id: number | number[];
  nguoi_bien_dich_id?: number | number[] | null;
  nha_xuat_ban_id: number | number[];
  thuong_hieu_id: number | number[];
  // Quan hệ n-n
  ngon_ngu_id?: number | number[] | null;
  do_tuoi_id: number | number[];
  anh_bia?: File;
}

export interface UpdateSachRequest {
  ten_sach?: string;
  ma_sach?: string;
  mo_ta?: string;
  gia_bia?: number;
  gia_ban?: number;
  trong_luong?: number;
  ngay_xuat_ban?: string;
  so_trang?: number;
  isbn?: string;
  nguoi_dich?: string;
  so_luong?: number;
  trang_thai?: boolean;
  // Quan hệ n-n - có thể là số hoặc mảng
  tac_gia_id?: number | number[];
  nha_cung_cap_id?: number | number[];
  nguoi_bien_dich_id?: number | number[] | null;
  nha_xuat_ban_id?: number | number[];
  thuong_hieu_id?: number | number[];
  // Quan hệ n-n
  ngon_ngu_id?: number | number[] | null;
  do_tuoi_id?: number | number[];
  anh_bia?: File;
}

export interface SachListResponse {
  message: string;
  success: boolean;
  data: Sach[];
}

export interface SachResponse {
  message: string;
  success: boolean;
  data: Sach;
}

// Lấy danh sách sách (hỗ trợ lọc theo nhiều danh mục, nhiều tác giả và nhiều ngôn ngữ)
// categories: mảng ID danh mục (ví dụ: [1, 2, 3])
// authors: mảng ID tác giả (ví dụ: [1, 2, 3])
// languages: mảng ID ngôn ngữ (ví dụ: [1, 2, 3])
export const getAllSach = async (categories?: number[], authors?: number[], languages?: number[]): Promise<Sach[]> => {
  try {
    const params: { categories?: string; 'tac-gia'?: string; languages?: string } = {};
    if (categories && categories.length > 0) {
      params.categories = categories.join(',');
    }
    if (authors && authors.length > 0) {
      params['tac-gia'] = authors.join(',');
    }
    if (languages && languages.length > 0) {
      params.languages = languages.join(',');
    }
    
    const response = await apiClient.get<SachListResponse>('/sach', { params });
    return response.data?.data || [];
  } catch (error: unknown) {
    console.error('Error getting all books:', error as Error);
    // Trả về mảng rỗng thay vì throw error để UI không bị crash
    return [];
  }
};

// Lấy sách theo slug (hoặc ID nếu slug là số)
export const getSachById = async (slug: string): Promise<Sach> => {
  try {
    if (!slug || slug.trim() === '') {
      throw new Error('Slug không được để trống');
    }
    
    // Encode slug để xử lý các ký tự đặc biệt trong URL
    const encodedSlug = encodeURIComponent(slug.trim());
    const response = await apiClient.get<SachResponse>(`/sach/${encodedSlug}`);
    
    if (!response.data?.data) {
      throw new Error('Không tìm thấy sách');
    }
    
    return response.data.data;
  } catch (error: unknown) {
    console.error('Error getting book by slug:', error);
    console.error('Slug used:', slug);
    throw error;
  }
};

// Tìm kiếm sách
export const searchSach = async (ten_sach: string): Promise<Sach[]> => {
  try {
    const response = await apiClient.get<SachListResponse>('/sach/search', {
      params: { keyword: ten_sach, ten_sach: ten_sach }
    });
    return response.data?.data || [];
  } catch (error: unknown) {
    console.error('Error searching books:', error);
    // Trả về mảng rỗng thay vì throw error để UI không bị crash
    return [];
  }
};

// Tạo sách mới
export const createSach = async (data: CreateSachRequest): Promise<Sach> => {
  const formData = new FormData();
  
  // Các trường bắt buộc
  formData.append('ten_sach', String(data.ten_sach || '').trim());
  formData.append('ma_sach', String(data.ma_sach || '').trim());
  formData.append('gia_bia', data.gia_bia.toString());
  formData.append('gia_ban', data.gia_ban.toString());
  formData.append('trong_luong', data.trong_luong.toString());
  
  // Quan hệ n-n: Gửi dưới dạng array (backend sẽ xử lý cả số và array)
  if (Array.isArray(data.tac_gia_id)) {
    data.tac_gia_id.forEach(id => formData.append('tac_gia_id', id.toString()));
  } else {
    formData.append('tac_gia_id', data.tac_gia_id.toString());
  }
  
  if (Array.isArray(data.nha_cung_cap_id)) {
    data.nha_cung_cap_id.forEach(id => formData.append('nha_cung_cap_id', id.toString()));
  } else {
    formData.append('nha_cung_cap_id', data.nha_cung_cap_id.toString());
  }
  
  if (data.nguoi_bien_dich_id !== undefined && data.nguoi_bien_dich_id !== null) {
    if (Array.isArray(data.nguoi_bien_dich_id)) {
      if (data.nguoi_bien_dich_id.length > 0) {
        data.nguoi_bien_dich_id.forEach(id => formData.append('nguoi_bien_dich_id', id.toString()));
      }
    } else {
      formData.append('nguoi_bien_dich_id', data.nguoi_bien_dich_id.toString());
    }
  }
  
  // Xử lý nhà xuất bản (có thể là số hoặc array)
  if (Array.isArray(data.nha_xuat_ban_id)) {
    data.nha_xuat_ban_id.forEach((id) => {
      formData.append('nha_xuat_ban_id[]', id.toString());
    });
  } else if (data.nha_xuat_ban_id) {
    formData.append('nha_xuat_ban_id[]', data.nha_xuat_ban_id.toString());
  }

  // Xử lý thương hiệu (có thể là số hoặc array)
  if (Array.isArray(data.thuong_hieu_id)) {
    data.thuong_hieu_id.forEach((id) => {
      formData.append('thuong_hieu_id[]', id.toString());
    });
  } else if (data.thuong_hieu_id) {
    formData.append('thuong_hieu_id[]', data.thuong_hieu_id.toString());
  }

  // Xử lý độ tuổi (có thể là số hoặc array)
  if (Array.isArray(data.do_tuoi_id)) {
    data.do_tuoi_id.forEach((id) => {
      formData.append('do_tuoi_id[]', id.toString());
    });
  } else if (data.do_tuoi_id) {
    formData.append('do_tuoi_id[]', data.do_tuoi_id.toString());
  }

  // Xử lý ngôn ngữ (có thể là số hoặc array, optional)
  if (data.ngon_ngu_id !== undefined && data.ngon_ngu_id !== null) {
    if (Array.isArray(data.ngon_ngu_id)) {
      data.ngon_ngu_id.forEach((id) => {
        formData.append('ngon_ngu_id[]', id.toString());
      });
    } else {
      formData.append('ngon_ngu_id[]', data.ngon_ngu_id.toString());
    }
  }
  
  // Debug: Ghi log các giá trị FormData
  console.log('FormData being sent:', {
    ten_sach: String(data.ten_sach || '').trim(),
    ma_sach: String(data.ma_sach || '').trim(),
    gia_bia: data.gia_bia,
    gia_ban: data.gia_ban,
    trong_luong: data.trong_luong,
    tac_gia_id: data.tac_gia_id,
    nha_xuat_ban_id: data.nha_xuat_ban_id,
    thuong_hieu_id: data.thuong_hieu_id,
    nha_cung_cap_id: data.nha_cung_cap_id,
    ngon_ngu_id: data.ngon_ngu_id,
    do_tuoi_id: data.do_tuoi_id,
    nguoi_bien_dich_id: data.nguoi_bien_dich_id,
    so_luong: data.so_luong
  });
  
  // Các trường optional (chỉ gửi nếu có giá trị)
  if (data.mo_ta && String(data.mo_ta).trim()) {
    formData.append('mo_ta', String(data.mo_ta).trim());
  }
  
  // Chuyển ngay_xuat_ban sang timestamp nếu có (chỉ gửi nếu có giá trị)
  if (data.ngay_xuat_ban && String(data.ngay_xuat_ban).trim() !== '') {
    const dateTimestamp = new Date(data.ngay_xuat_ban).getTime();
    if (!isNaN(dateTimestamp)) {
      formData.append('ngay_xuat_ban', dateTimestamp.toString());
    }
  }
  
  if (data.so_trang && data.so_trang > 0) {
    formData.append('so_trang', data.so_trang.toString());
  }
  
  if (data.isbn && String(data.isbn).trim()) {
    formData.append('isbn', String(data.isbn).trim());
  }
  
  if (data.nguoi_dich && String(data.nguoi_dich).trim()) {
    formData.append('nguoi_dich', String(data.nguoi_dich).trim());
  }
  
  // Thêm so_luong (luôn gửi, mặc định là 0)
  if (data.so_luong !== undefined && data.so_luong !== null) {
    formData.append('so_luong', data.so_luong.toString());
  } else {
    formData.append('so_luong', '0');
  }
  
  formData.append('trang_thai', data.trang_thai !== undefined ? data.trang_thai.toString() : 'true');
  
  if (data.anh_bia) {
    formData.append('hinh_anh', data.anh_bia);
  }

  const response = await apiClient.post<SachResponse>('/sach', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
};

// Cập nhật sách
export const updateSach = async (id: number, data: UpdateSachRequest): Promise<Sach> => {
  const formData = new FormData();
  
  // Các trường bắt buộc (phải gửi để backend validate)
  // Đảm bảo luôn gửi các trường này
  formData.append('ten_sach', String(data.ten_sach || '').trim());
  formData.append('ma_sach', String(data.ma_sach || '').trim());
  formData.append('gia_bia', (data.gia_bia ?? 0).toString());
  formData.append('gia_ban', (data.gia_ban ?? 0).toString());
  formData.append('trong_luong', (data.trong_luong ?? 0).toString());
  
  // Các trường optional
  if (data.mo_ta !== undefined) {
    if (data.mo_ta && String(data.mo_ta).trim()) {
      formData.append('mo_ta', String(data.mo_ta).trim());
    } else {
      formData.append('mo_ta', '');
    }
  }
  
  // Chuyển ngay_xuat_ban sang timestamp nếu có (chỉ gửi nếu có giá trị)
  if (data.ngay_xuat_ban && String(data.ngay_xuat_ban).trim() !== '') {
    const dateTimestamp = new Date(data.ngay_xuat_ban).getTime();
    if (!isNaN(dateTimestamp)) {
      formData.append('ngay_xuat_ban', dateTimestamp.toString());
    }
  }
  
  if (data.so_trang !== undefined && data.so_trang > 0) {
    formData.append('so_trang', data.so_trang.toString());
  }
  
  if (data.isbn !== undefined) {
    if (data.isbn && String(data.isbn).trim()) {
      formData.append('isbn', String(data.isbn).trim());
    } else {
      formData.append('isbn', '');
    }
  }
  
  if (data.nguoi_dich !== undefined) {
    if (data.nguoi_dich && String(data.nguoi_dich).trim()) {
      formData.append('nguoi_dich', String(data.nguoi_dich).trim());
    } else {
      formData.append('nguoi_dich', '');
    }
  }
  
  // Thêm so_luong vào cập nhật
  if (data.so_luong !== undefined && data.so_luong !== null) {
    formData.append('so_luong', data.so_luong.toString());
  }
  
  if (data.trang_thai !== undefined) {
    formData.append('trang_thai', data.trang_thai.toString());
  }
  
  // Quan hệ n-n: Tác giả (chỉ gửi nếu có)
  if (data.tac_gia_id !== undefined) {
    if (Array.isArray(data.tac_gia_id)) {
      data.tac_gia_id.forEach(id => formData.append('tac_gia_id', id.toString()));
    } else {
      formData.append('tac_gia_id', data.tac_gia_id.toString());
    }
  }
  
  // Quan hệ n-n: Nhà cung cấp (chỉ gửi nếu có)
  if (data.nha_cung_cap_id !== undefined) {
    if (Array.isArray(data.nha_cung_cap_id)) {
      data.nha_cung_cap_id.forEach(id => formData.append('nha_cung_cap_id', id.toString()));
    } else {
      formData.append('nha_cung_cap_id', data.nha_cung_cap_id.toString());
    }
  }
  
  // Quan hệ n-n: Người biên dịch (có thể null để xóa)
  if (data.nguoi_bien_dich_id !== undefined) {
    if (data.nguoi_bien_dich_id === null || (Array.isArray(data.nguoi_bien_dich_id) && data.nguoi_bien_dich_id.length === 0)) {
      // Gửi empty để xóa tất cả
      formData.append('nguoi_bien_dich_id', '');
    } else if (Array.isArray(data.nguoi_bien_dich_id)) {
      data.nguoi_bien_dich_id.forEach(id => formData.append('nguoi_bien_dich_id', id.toString()));
    } else {
      formData.append('nguoi_bien_dich_id', data.nguoi_bien_dich_id.toString());
    }
  }
  
  // Quan hệ 1-n
  // Xử lý nhà xuất bản (có thể là số hoặc array)
  if (data.nha_xuat_ban_id !== undefined && data.nha_xuat_ban_id !== null) {
    if (Array.isArray(data.nha_xuat_ban_id)) {
      data.nha_xuat_ban_id.forEach((id) => {
        formData.append('nha_xuat_ban_id[]', id.toString());
      });
    } else {
      formData.append('nha_xuat_ban_id[]', data.nha_xuat_ban_id.toString());
    }
  }

  // Xử lý thương hiệu (có thể là số hoặc array)
  if (data.thuong_hieu_id !== undefined && data.thuong_hieu_id !== null) {
    if (Array.isArray(data.thuong_hieu_id)) {
      data.thuong_hieu_id.forEach((id) => {
        formData.append('thuong_hieu_id[]', id.toString());
      });
    } else {
      formData.append('thuong_hieu_id[]', data.thuong_hieu_id.toString());
    }
  }
  // Xử lý độ tuổi (có thể là số hoặc array)
  if (data.do_tuoi_id !== undefined && data.do_tuoi_id !== null) {
    if (Array.isArray(data.do_tuoi_id)) {
      data.do_tuoi_id.forEach((id) => {
        formData.append('do_tuoi_id[]', id.toString());
      });
    } else {
      formData.append('do_tuoi_id[]', data.do_tuoi_id.toString());
    }
  }

  // Xử lý ngôn ngữ (có thể là số hoặc array, optional)
  if (data.ngon_ngu_id !== undefined && data.ngon_ngu_id !== null) {
    if (Array.isArray(data.ngon_ngu_id)) {
      data.ngon_ngu_id.forEach((id) => {
        formData.append('ngon_ngu_id[]', id.toString());
      });
    } else {
      formData.append('ngon_ngu_id[]', data.ngon_ngu_id.toString());
    }
  }
  
  if (data.anh_bia) {
    formData.append('hinh_anh', data.anh_bia);
  }

  const response = await apiClient.put<SachResponse>(`/sach/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data.data;
};

// Xóa sách
export const deleteSach = async (id: number): Promise<void> => {
  await apiClient.delete(`/sach/${id}`);
};

// ==================== DỮ LIỆU THAM CHIẾU ====================

export interface TacGia {
  tac_gia_id: number;
  ten_tac_gia: string;
  tieu_su?: string;
}

export interface NhaXuatBan {
  nha_xuat_ban_id: number;
  ten_nha_xuat_ban: string;
}

export interface ThuongHieu {
  thuong_hieu_id: number;
  ten_thuong_hieu: string;
}

export interface NhaCungCap {
  nha_cung_cap_id: number;
  ten_nha_cung_cap: string;
  dia_chi?: string;
  sdt?: string;
}

// Lấy danh sách tác giả
export const getAllTacGia = async (): Promise<TacGia[]> => {
  const response = await apiClient.get<{ success: boolean; data: TacGia[] }>('/tacgia');
  return response.data.data;
};

// Lấy danh sách nhà xuất bản
export const getAllNhaXuatBan = async (): Promise<NhaXuatBan[]> => {
  const response = await apiClient.get<{ success: boolean; data: NhaXuatBan[] }>('/nhaxuatban');
  return response.data.data;
};

// Lấy danh sách thương hiệu
export const getAllThuongHieu = async (): Promise<ThuongHieu[]> => {
  const response = await apiClient.get<{ success: boolean; data: ThuongHieu[] }>('/thuonghieu');
  return response.data.data;
};

// Lấy danh sách nhà cung cấp
export const getAllNhaCungCap = async (): Promise<NhaCungCap[]> => {
  const response = await apiClient.get<{ success: boolean; data: NhaCungCap[] }>('/nhacungcap');
  return response.data.data;
};

// Xuất lại từ các service riêng biệt
export type { NgonNgu } from './ngonNguService';
export type { DoTuoi } from './doTuoiService';
export type { NguoiBienDich } from './nguoiBienDichService';
export { getAllNgonNgu } from './ngonNguService';
export { getAllDoTuoi } from './doTuoiService';
export { getAllNguoiBienDich } from './nguoiBienDichService';

// Sắp xếp sách
export interface SortSachParams {
  sortBy: 'sach_id' | 'ten_sach' | 'tacgia_id' | 'nhaxuatban_id' | 'thuonghieu_id' | 'nhacungcap_id' | 'danhmuc_id' | 'ngay_tao';
  order: 'asc' | 'desc';
}

export const sortSach = async (params: SortSachParams): Promise<Sach[]> => {
  const response = await apiClient.get<SachListResponse>('/sach/sort', {
    params
  });
  return response.data.data;
};

// Lấy danh sách sách đã được đặt
export const getSachDaDat = async (): Promise<Sach[]> => {
  try {
    const response = await apiClient.get<SachListResponse>('/sach/da-dat');
    return response.data?.data || [];
  } catch (error: unknown) {
    console.error('Error getting books that have been ordered:', error as Error);
    return [];
  }
};

// ==================== HELPER FUNCTIONS ====================

/**
 * Lấy danh sách tác giả từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên tác giả
 */
export const getTacGiaNames = (book: Sach): string[] => {
  if (book.sach_tacgia && book.sach_tacgia.length > 0) {
    return book.sach_tacgia.map(st => st.tacgia.ten_tac_gia);
  }
  return [];
};

/**
 * Lấy tác giả đầu tiên (để backward compatibility)
 * @param book - Đối tượng sách
 * @returns Tên tác giả đầu tiên hoặc "Chưa có"
 */
export const getFirstTacGiaName = (book: Sach): string => {
  const authors = getTacGiaNames(book);
  return authors.length > 0 ? authors[0] : 'Chưa có';
};

/**
 * Lấy danh sách ID tác giả từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng ID tác giả
 */
export const getTacGiaIds = (book: Sach): number[] => {
  if (book.sach_tacgia && book.sach_tacgia.length > 0) {
    return book.sach_tacgia.map(st => st.tacgia.tac_gia_id);
  }
  return [];
};

/**
 * Lấy danh sách nhà xuất bản từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên nhà xuất bản
 */
export const getNhaXuatBanNames = (book: Sach): string[] => {
  if (book.sach_nhaxuatban && book.sach_nhaxuatban.length > 0) {
    return book.sach_nhaxuatban.map(sn => sn.nhaxuatban.ten_nha_xuat_ban);
  }
  return [];
};

/**
 * Lấy danh sách ID nhà xuất bản từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng ID nhà xuất bản
 */
export const getNhaXuatBanIds = (book: Sach): number[] => {
  if (book.sach_nhaxuatban && book.sach_nhaxuatban.length > 0) {
    return book.sach_nhaxuatban.map(sn => sn.nhaxuatban.nha_xuat_ban_id);
  }
  return [];
};

/**
 * Lấy danh sách thương hiệu từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên thương hiệu
 */
export const getThuongHieuNames = (book: Sach): string[] => {
  if (book.sach_thuonghieu && book.sach_thuonghieu.length > 0) {
    return book.sach_thuonghieu.map(st => st.thuonghieu.ten_thuong_hieu);
  }
  return [];
};

/**
 * Lấy danh sách ID thương hiệu từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng ID thương hiệu
 */
export const getThuongHieuIds = (book: Sach): number[] => {
  if (book.sach_thuonghieu && book.sach_thuonghieu.length > 0) {
    return book.sach_thuonghieu.map(st => st.thuonghieu.thuong_hieu_id);
  }
  return [];
};

/**
 * Lấy danh sách độ tuổi từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên độ tuổi
 */
export const getDoTuoiNames = (book: Sach): string[] => {
  if (book.sach_dotuoi && book.sach_dotuoi.length > 0) {
    return book.sach_dotuoi.map(sd => sd.dotuoi.ten_do_tuoi);
  }
  return [];
};

/**
 * Lấy danh sách ID độ tuổi từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng ID độ tuổi
 */
export const getDoTuoiIds = (book: Sach): number[] => {
  if (book.sach_dotuoi && book.sach_dotuoi.length > 0) {
    return book.sach_dotuoi.map(sd => sd.dotuoi.do_tuoi_id);
  }
  return [];
};

/**
 * Lấy danh sách ngôn ngữ từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên ngôn ngữ
 */
export const getNgonNguNames = (book: Sach): string[] => {
  if (book.sach_ngonngu && book.sach_ngonngu.length > 0) {
    return book.sach_ngonngu.map(sn => sn.ngonngu.ten_ngon_ngu);
  }
  return [];
};

/**
 * Lấy danh sách ID ngôn ngữ từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng ID ngôn ngữ
 */
export const getNgonNguIds = (book: Sach): number[] => {
  if (book.sach_ngonngu && book.sach_ngonngu.length > 0) {
    return book.sach_ngonngu.map(sn => sn.ngonngu.ngon_ngu_id);
  }
  return [];
};

/**
 * Lấy danh sách nhà cung cấp từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên nhà cung cấp
 */
export const getNhaCungCapNames = (book: Sach): string[] => {
  if (book.sach_nhacungcap && book.sach_nhacungcap.length > 0) {
    return book.sach_nhacungcap.map(sn => sn.nhacungcap.ten_nha_cung_cap);
  }
  return [];
};

/**
 * Lấy nhà cung cấp đầu tiên (để backward compatibility)
 * @param book - Đối tượng sách
 * @returns Đối tượng nhà cung cấp đầu tiên hoặc null
 */
export const getFirstNhaCungCap = (book: Sach): NhaCungCap | null => {
  if (book.sach_nhacungcap && book.sach_nhacungcap.length > 0) {
    return book.sach_nhacungcap[0].nhacungcap;
  }
  return null;
};

/**
 * Lấy danh sách người biên dịch từ quan hệ n-n
 * @param book - Đối tượng sách
 * @returns Mảng tên người biên dịch
 */
export const getNguoiBienDichNames = (book: Sach): string[] => {
  if (book.sach_nguoibiendich && book.sach_nguoibiendich.length > 0) {
    return book.sach_nguoibiendich.map(sn => sn.nguoibiendich.ten_nguoi_bien_dich);
  }
  return [];
};

/**
 * Lấy người biên dịch đầu tiên (để backward compatibility)
 * @param book - Đối tượng sách
 * @returns Đối tượng người biên dịch đầu tiên hoặc null
 */
export const getFirstNguoiBienDich = (book: Sach): {
  nguoi_bien_dich_id: number;
  ten_nguoi_bien_dich: string;
  email?: string;
} | null => {
  if (book.sach_nguoibiendich && book.sach_nguoibiendich.length > 0) {
    return book.sach_nguoibiendich[0].nguoibiendich;
  }
  return null;
};
