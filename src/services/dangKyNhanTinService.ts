import apiClient from '../lib/api';

export interface DangKyNhanTinResponse {
  message: string;
  success: boolean;
  data: {
    email: string;
    trang_thai: boolean;
  } | null;
}

/**
 * Đăng ký nhận tin khi có sách mới
 */
export const dangKyNhanTin = async (email: string): Promise<DangKyNhanTinResponse> => {
  const response = await apiClient.post<DangKyNhanTinResponse>('/dangky-nhantin/dang-ky', {
    email
  });
  return response.data;
};

/**
 * Hủy đăng ký nhận tin
 */
export const huyDangKyNhanTin = async (email: string, token?: string): Promise<DangKyNhanTinResponse> => {
  const response = await apiClient.post<DangKyNhanTinResponse>('/dangky-nhantin/huy-dang-ky', {
    email,
    token
  });
  return response.data;
};

/**
 * Kiểm tra trạng thái đăng ký
 */
export const kiemTraDangKy = async (email: string): Promise<DangKyNhanTinResponse> => {
  const response = await apiClient.get<DangKyNhanTinResponse>('/dangky-nhantin/kiem-tra', {
    params: { email }
  });
  return response.data;
};
