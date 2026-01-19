import apiClient from '../lib/api';

export interface AdminLoginRequest {
  email: string;
  mat_khau: string;
}

export interface AdminInfo {
  id: number;
  ten_dang_nhap: string;
  ten_hien_thi: string;
  email: string;
}

export interface AdminLoginResponse {
  message: string;
  success: boolean;
  token: string;
  admin: AdminInfo;
}

// Đăng nhập admin
export const loginAdmin = async (credentials: AdminLoginRequest): Promise<AdminLoginResponse> => {
  try {
    console.log('Sending login request to:', '/admin/login', 'with:', { email: credentials.email });
    const response = await apiClient.post<AdminLoginResponse>('/admin/login', credentials);
    console.log('Raw response:', response);
    console.log('Response data:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error in loginAdmin service:', error);
    throw error;
  }
};

// Xác thực token
export const verifyAdminToken = async () => {
  const response = await apiClient.get<{ success: boolean; admin: AdminInfo }>('/admin/verify');
  return response.data;
};

// Lấy thông tin admin hiện tại
export const getCurrentAdmin = async (): Promise<AdminInfo> => {
  const response = await apiClient.get<{ success: boolean; admin: AdminInfo }>('/admin/profile');
  return response.data.admin;
};

// Đăng xuất admin
export const logoutAdmin = async () => {
  const response = await apiClient.post<{ success: boolean; message: string }>('/admin/logout');
  return response.data;
};

// Lấy thống kê dashboard
export interface DashboardStats {
  // Tổng (tất cả thời gian)
  totalSach: number;
  totalDonHang: number;
  totalKhachHang: number;
  totalDoanhThu: number;
  // Số liệu tháng được chọn
  sachThangChon?: number;
  donHangThangChon?: number;
  khachHangThangChon?: number;
  doanhThuThangChon?: number;
  // Phần trăm thay đổi
  changeSach: string;
  changeDonHang: string;
  changeKhachHang: string;
  changeDoanhThu: string;
  // Thông tin tháng
  selectedMonth?: number;
  selectedYear?: number;
  monthName?: string;
  compareMonth?: number;
  compareYear?: number;
  compareMonthName?: string;
  currentTime?: string;
}

export interface DashboardStatsResponse {
  message: string;
  success: boolean;
  data: DashboardStats;
}

export const getDashboardStats = async (
  month?: number, 
  year?: number, 
  compareMonth?: number, 
  compareYear?: number
): Promise<DashboardStats> => {
  const params: { month?: string; year?: string; compareMonth?: string; compareYear?: string } = {};
  if (month !== undefined) params.month = month.toString();
  if (year !== undefined) params.year = year.toString();
  if (compareMonth !== undefined) params.compareMonth = compareMonth.toString();
  if (compareYear !== undefined) params.compareYear = compareYear.toString();
  
  const response = await apiClient.get<DashboardStatsResponse>('/admin/stats', { params });
  return response.data.data;
};

// Lấy danh sách các tháng có doanh thu
export interface MonthWithRevenue {
  year: number;
  month: number;
  revenue: number;
  monthName: string;
}

export interface MonthsWithRevenueResponse {
  message: string;
  success: boolean;
  data: MonthWithRevenue[];
}

export const getMonthsWithRevenue = async (): Promise<MonthWithRevenue[]> => {
  const response = await apiClient.get<MonthsWithRevenueResponse>('/admin/months-with-revenue');
  return response.data.data;
};

// Lấy thống kê công khai (không cần đăng nhập)
export interface PublicStats {
  totalKhachHang: number;
  totalSachDaBan: number;
}

export interface PublicStatsResponse {
  message: string;
  success: boolean;
  data: PublicStats;
}

export const getPublicStats = async (): Promise<PublicStats> => {
  const response = await apiClient.get<PublicStatsResponse>('/admin/public-stats');
  return response.data.data;
};

