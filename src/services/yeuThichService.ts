import apiClient from '../lib/api';
import type { Sach } from './sachService';

export interface YeuThich {
  yeu_thich_id: number;
  khach_hang_id: number;
  sach_id: number;
  ngay_tao?: string;
  sach?: Sach;
}

export interface YeuThichListResponse {
  message: string;
  success: boolean;
  data: YeuThich[];
}

export interface YeuThichResponse {
  message: string;
  success: boolean;
  data: YeuThich | boolean | null;
}

export interface AddYeuThichRequest {
  khach_hang_id: number;
  sach_id: number;
}

// Lấy danh sách yêu thích của khách hàng
export const getYeuThichByKhachHangId = async (khachHangId: number): Promise<YeuThich[]> => {
  const response = await apiClient.get<YeuThichListResponse>(`/yeuthich/khachhang/${khachHangId}`);
  return response.data.data || [];
};

// Kiểm tra sách đã có trong yêu thích chưa
export const checkYeuThich = async (khachHangId: number, sachId: number): Promise<boolean> => {
  try {
    const response = await apiClient.get<YeuThichResponse>(`/yeuthich/check/${khachHangId}/${sachId}`);
    return response.data.data === true;
  } catch (error) {
    return false;
  }
};

// Thêm sách vào yêu thích
export const addYeuThich = async (data: AddYeuThichRequest): Promise<YeuThich> => {
  const response = await apiClient.post<YeuThichResponse>('/yeuthich', {
    khach_hang_id: data.khach_hang_id,
    sach_id: data.sach_id
  });
  return response.data.data as YeuThich;
};

// Xóa sách khỏi yêu thích
export const removeYeuThich = async (data: AddYeuThichRequest): Promise<void> => {
  await apiClient.delete('/yeuthich', {
    data: {
      khach_hang_id: data.khach_hang_id,
      sach_id: data.sach_id
    }
  });
};

// Xóa tất cả yêu thích của khách hàng
export const removeAllYeuThich = async (khachHangId: number): Promise<void> => {
  await apiClient.delete(`/yeuthich/khachhang/${khachHangId}/all`);
};

