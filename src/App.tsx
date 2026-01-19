import { useEffect } from "react";
import { Toaster } from "sonner";
import UserTrangChu from "./pages/user/UserTrangChu";
import UserSach from "./pages/user/UserSach";
import UserChiTietSach from "./pages/user/UserChiTietSach";
import UserDanhMuc from "./pages/user/UserDanhMuc";
import UserKhongTimThay from "./pages/user/UserKhongTimThay";
import UserLogin from "./pages/user/UserLogin";
import UserRegister from "./pages/user/UserRegister";
import UserForgotPassword from "./pages/user/UserForgotPassword";
import UserResetPassword from "./pages/user/UserResetPassword";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminQuanLySach from "./pages/admin/AdminQuanLySach";
import AdminQuanLyDanhMuc from "./pages/admin/AdminQuanLyDanhMuc";
import AdminQuanLyKhachHang from "./pages/admin/AdminQuanLyKhachHang";
import AdminQuanLyNhaCungCap from "./pages/admin/AdminQuanLyNhaCungCap";
import AdminQuanLyTacGia from "./pages/admin/AdminQuanLyTacGia";
import AdminQuanLyThuongHieu from "./pages/admin/AdminQuanLyThuongHieu";
import AdminQuanLyNhaXuatBan from "./pages/admin/AdminQuanLyNhaXuatBan";
import AdminVourcher from "./pages/admin/AdminVourcher";
import TuyenBaoVe from "./components/TuyenBaoVe";
import Layout from "./components/layout/Layout";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "./contexts/AuthProvider";
import { UserAuthProvider } from "./contexts/UserAuthProvider";
import { CartProvider } from "./contexts/CartContext.tsx";
import AdminQuanLyNgonNgu from "./pages/admin/AdminQuanLyNgonNgu";
import AdminQuanLyDoTuoi from "./pages/admin/AdminQuanLyDoTuoi";
import AdminQuanLyNguoiBienDich from "./pages/admin/AdminQuanLyNguoiBienDich";
import AdminQuanLyDanhMucCha from "./pages/admin/AdminQuanLyDanhMucCha";
import AdminQuanLyPhuongThucThanhToan from "./pages/admin/AdminQuanLyPhuongThucThanhToan";
import AdminQuanLyPhuongThucGiaoHang from "./pages/admin/AdminQuanLyPhuongThucGiaoHang";
import AdminDonHang from "./pages/admin/AdminDonHang";
import AdminQuanLyDanhGia from "./pages/admin/AdminQuanLyDanhGia";
import UserGioHang from "./pages/user/UserGioHang";
import UserThanhToan from "./pages/user/UserThanhToan";
import UserProfile from "./pages/user/UserProfile";
import UserOrders from "./pages/user/UserOrders";
import UserSettings from "./pages/user/UserSettings";
import UserVnpayPayment from "./pages/user/UserVnpayPayment.tsx";
import UserSepayPayment from "./pages/user/UserSepayPayment.tsx";
import UserVeChungToi from "./pages/user/UserVeChungToi.tsx";
import UserLienHe from "./pages/user/UserLienHe.tsx";
import UserTuyenDung from "./pages/user/UserTuyenDung.tsx";
import UserTrangTinTuc from "./pages/user/UserTrangTinTuc.tsx";
import UserCauHoi from "./pages/user/UserCauHoi.tsx";
import UserTrangHuongDan from "./pages/user/UserTrangHuongDan.tsx";
import UserChinhSachDoiTra from "./pages/user/UserChinhSachDoiTra.tsx";
import UserChinhSachBaoMat from "./pages/user/UserChinhSachBaoMat.tsx";
import UserDieuKhoan from "./pages/user/UserDieuKhoan.tsx";
import UserSitemap from "./pages/user/UserSitemap.tsx";
import UserYeuThich from "./pages/user/UserYeuThich.tsx";
// Component để scroll to top khi route thay đổi
const ScrollToTopOnRouteChange = () => {
  const { pathname, search } = useLocation();

  useEffect(() => {
    // Scroll lên đầu trang ngay lập tức khi route thay đổi
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
};

function App() {
  const GOOGLE_CLIENT_ID =
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    "840975589746-295fi02c0d77emm161h3349p6gumv08e.apps.googleusercontent.com";

  return (
    // Provider quản lý authentication state
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <UserAuthProvider>
          <CartProvider>
            <Toaster
              position="bottom-right"
              expand={true}
              richColors={true}
              closeButton={true}
              gap={12}
              offset={20}
              toastOptions={{
                duration: 5000,
              }}
            />
            <BrowserRouter>
              <ScrollToTopOnRouteChange />
              <Routes>
                {/* User Authentication Routes */}
                <Route path="/dang-nhap" element={<UserLogin />} />
                <Route path="/dang-ky" element={<UserRegister />} />
                <Route path="/quen-mat-khau" element={<UserForgotPassword />} />
                <Route
                  path="/dat-lai-mat-khau"
                  element={<UserResetPassword />}
                />
                {/* Redirect route cũ để tương thích */}
                <Route
                  path="/reset-password"
                  element={<Navigate to="/dat-lai-mat-khau" replace />}
                />

                {/* User Routes with Layout */}
                <Route
                  path="/"
                  element={
                    <Layout>
                      <UserTrangChu />
                    </Layout>
                  }
                />
                <Route
                  path="/sach"
                  element={
                    <Layout>
                      <UserSach />
                    </Layout>
                  }
                />
                <Route
                  path="/sach/:slug"
                  element={
                    <Layout>
                      <UserChiTietSach />
                    </Layout>
                  }
                />
                <Route
                  path="/danh-muc"
                  element={
                    <Layout>
                      <UserDanhMuc />
                    </Layout>
                  }
                />
                <Route
                  path="/gio-hang"
                  element={
                    <Layout>
                      <UserGioHang />
                    </Layout>
                  }
                />
                <Route
                  path="/yeu-thich"
                  element={
                    <Layout>
                      <UserYeuThich />
                    </Layout>
                  }
                />
                <Route
                  path="/thanh-toan"
                  element={
                    <Layout>
                      <UserThanhToan />
                    </Layout>
                  }
                />
                <Route
                  path="/ho-so"
                  element={
                    <Layout>
                      <UserProfile />
                    </Layout>
                  }
                />
                <Route
                  path="/don-hang"
                  element={
                    <Layout>
                      <UserOrders />
                    </Layout>
                  }
                />
                <Route
                  path="/cai-dat"
                  element={
                    <Layout>
                      <UserSettings />
                    </Layout>
                  }
                />
                <Route
                  path="/thanh-toan-vnpay"
                  element={
                    <Layout>
                      <UserVnpayPayment />
                    </Layout>
                  }
                />
                <Route
                  path="/thanh-toan-sepay"
                  element={
                    <Layout>
                      <UserSepayPayment />
                    </Layout>
                  }
                />
                <Route
                  path="/ve-chung-toi"
                  element={
                    <Layout>
                      <UserVeChungToi />
                    </Layout>
                  }
                />
                <Route
                  path="/lien-he"
                  element={
                    <Layout>
                      <UserLienHe />
                    </Layout>
                  }
                />
                <Route
                  path="/tuyen-dung"
                  element={
                    <Layout>
                      <UserTuyenDung />
                    </Layout>
                  }
                />
                <Route
                  path="/tin-tuc"
                  element={
                    <Layout>
                      <UserTrangTinTuc />
                    </Layout>
                  }
                />
                <Route
                  path="/cau-hoi-thuong-gap"
                  element={
                    <Layout>
                      <UserCauHoi />
                    </Layout>
                  }
                />
                <Route
                  path="/huong-dan"
                  element={
                    <Layout>
                      <UserTrangHuongDan />
                    </Layout>
                  }
                />
                <Route
                  path="/chinh-sach-doi-tra"
                  element={
                    <Layout>
                      <UserChinhSachDoiTra />
                    </Layout>
                  }
                />
                <Route
                  path="/chinh-sach-bao-mat"
                  element={
                    <Layout>
                      <UserChinhSachBaoMat />
                    </Layout>
                  }
                />
                <Route
                  path="/dieu-khoan"
                  element={
                    <Layout>
                      <UserDieuKhoan />
                    </Layout>
                  }
                />
                <Route
                  path="/ban-do-trang"
                  element={
                    <Layout>
                      <UserSitemap />
                    </Layout>
                  }
                />

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin/dashboard"
                  element={
                    <TuyenBaoVe>
                      <AdminDashboard />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/sach"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLySach />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/danhmuc"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyDanhMuc />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/khachhang"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyKhachHang />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/danhmuccha"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyDanhMucCha />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/ngonngu"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyNgonNgu />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/dotuoi"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyDoTuoi />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/nguoibiendich"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyNguoiBienDich />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/nhacungcap"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyNhaCungCap />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/tacgia"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyTacGia />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/thuonghieu"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyThuongHieu />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/nhaxuatban"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyNhaXuatBan />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/voucher"
                  element={
                    <TuyenBaoVe>
                      <AdminVourcher />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/phuongthucthanhtoan"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyPhuongThucThanhToan />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/phuongthucgiaohang"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyPhuongThucGiaoHang />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/donhang"
                  element={
                    <TuyenBaoVe>
                      <AdminDonHang />
                    </TuyenBaoVe>
                  }
                />
                <Route
                  path="/admin/danhgia"
                  element={
                    <TuyenBaoVe>
                      <AdminQuanLyDanhGia />
                    </TuyenBaoVe>
                  }
                />

                {/* Redirect /admin to /admin/login */}
                <Route
                  path="/admin"
                  element={<Navigate to="/admin/login" replace />}
                />

                {/* 404 - Standalone page without Layout */}
                <Route path="*" element={<UserKhongTimThay />} />
              </Routes>
            </BrowserRouter>
          </CartProvider>
        </UserAuthProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
