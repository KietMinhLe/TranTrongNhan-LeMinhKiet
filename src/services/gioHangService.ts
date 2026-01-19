import apiClient from '../lib/api';
import type { KhachHang } from './khachHangService';

// ==================== QUẢN LÝ GIỎ HÀNG ====================
export interface GioHang {
  gio_hang_id: number;
  khach_hang_id?: number;
  session_id?: string;
  ngay_tao?: string;
  ngay_cap_nhat?: string;
  khachhang?: KhachHang;
}

export interface GioHangListResponse {
  message: string;
  success: boolean;
  data: GioHang[];
}

export interface GioHangResponse {
  message: string;
  success: boolean;
  data: GioHang;
}

// Lấy giỏ hàng theo ID
export const getGioHangById = async (id: number): Promise<GioHang> => {
  const response = await apiClient.get<GioHangResponse>(`/giohang/${id}`);
  return response.data.data;
};

// Tạo giỏ hàng mới hoặc lấy giỏ hàng hiện có
export const createGioHang = async (khachHangId?: number, sessionId?: string): Promise<GioHang> => {
  const requestData: { khach_hang_id?: number; session_id?: string } = {};
  
  if (khachHangId !== undefined && khachHangId !== null) {
    requestData.khach_hang_id = Number(khachHangId);
  }
  
  if (sessionId !== undefined && sessionId !== null && sessionId.trim() !== '') {
    requestData.session_id = sessionId.trim();
  }

  console.log('📤 Gửi request tạo giỏ hàng:', requestData);
  const response = await apiClient.post<GioHangResponse>('/giohang', requestData);
  console.log('📥 Response tạo giỏ hàng:', response.data);
  
  if (!response.data.success || !response.data.data) {
    throw new Error(response.data.message || 'Không thể tạo giỏ hàng');
  }
  
  return response.data.data;
};

// Lấy hoặc tạo giỏ hàng
export const getOrCreateGioHang = async (khachHangId?: number, sessionId?: string): Promise<GioHang> => {
  try {
    // Tạo hoặc lấy giỏ hàng (backend sẽ tự động kiểm tra và trả về giỏ hàng hiện có nếu đã có)
    const gioHang = await createGioHang(khachHangId, sessionId);
    
    if (!gioHang || !gioHang.gio_hang_id) {
      throw new Error('Không thể tạo hoặc lấy giỏ hàng');
    }
    
    return gioHang;
  } catch (error) {
    console.error('❌ Lỗi khi lấy/tạo giỏ hàng:', error);
    throw error;
  }
};

// Xóa giỏ hàng
export const deleteGioHang = async (id: number): Promise<void> => {
  await apiClient.delete(`/giohang/${id}`);
};

