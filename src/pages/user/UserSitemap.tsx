import { Link } from "react-router-dom";
import { BookOpen, ShoppingCart, User, Info, HelpCircle } from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";

const UserSitemap = () => {
  const sections = [
    {
      icon: BookOpen,
      title: "Mua Sắm",
      links: [
        { label: "Trang Chủ", path: "/" },
        { label: "Tất Cả Sách", path: "/sach" },
        { label: "Danh Mục", path: "/danh-muc" },
        { label: "Sách Văn Học", path: "/sach?category=van-hoc" },
        { label: "Sách Kinh Tế", path: "/sach?category=kinh-te" },
        { label: "Sách Công Nghệ", path: "/sach?category=cong-nghe" },
        { label: "Sách Thiếu Nhi", path: "/sach?category=thieu-nhi" },
      ],
      color: "from-blue-500 to-cyan-600",
    },
    {
      icon: ShoppingCart,
      title: "Tài Khoản & Đơn Hàng",
      links: [
        { label: "Giỏ Hàng", path: "/gio-hang" },
        { label: "Thanh Toán", path: "/thanh-toan" },
        { label: "Đơn Hàng Của Tôi", path: "/don-hang" },
        { label: "Hồ Sơ", path: "/ho-so" },
        { label: "Cài Đặt", path: "/cai-dat" },
      ],
      color: "from-green-500 to-emerald-600",
    },
    {
      icon: User,
      title: "Tài Khoản",
      links: [
        { label: "Đăng Nhập", path: "/dang-nhap" },
        { label: "Đăng Ký", path: "/dang-ky" },
      ],
      color: "from-purple-500 to-pink-600",
    },
    {
      icon: Info,
      title: "Thông Tin",
      links: [
        { label: "Về Chúng Tôi", path: "/ve-chung-toi" },
        { label: "Liên Hệ", path: "/lien-he" },
        { label: "Tuyển Dụng", path: "/tuyen-dung" },
        { label: "Tin Tức", path: "/tin-tuc" },
      ],
      color: "from-orange-500 to-red-600",
    },
    {
      icon: HelpCircle,
      title: "Hỗ Trợ",
      links: [
        { label: "Câu Hỏi Thường Gặp", path: "/cau-hoi-thuong-gap" },
        { label: "Hướng Dẫn Mua Hàng", path: "/huong-dan" },
        { label: "Chính Sách Đổi Trả", path: "/chinh-sach-doi-tra" },
        { label: "Chính Sách Bảo Mật", path: "/chinh-sach-bao-mat" },
        { label: "Điều Khoản Sử Dụng", path: "/dieu-khoan" },
        { label: "Sitemap", path: "/ban-do-trang" },
      ],
      color: "from-indigo-500 to-blue-600",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-950 dark:to-slate-900 py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Sitemap
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Tìm đường đến mọi trang trên website của chúng tôi
          </p>
        </div>

        {/* Sitemap Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sections.map((section, index) => {
            const Icon = section.icon;
            return (
              <Card
                key={index}
                className="border-0 shadow-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm hover:shadow-xl transition-shadow"
              >
                <CardContent className="p-6">
                  <div
                    className={`h-14 w-14 rounded-xl bg-gradient-to-br ${section.color} flex items-center justify-center mb-4`}
                  >
                    <Icon className="h-7 w-7 text-white" />
                  </div>
                  <h2 className="text-xl font-bold mb-4 text-slate-900 dark:text-slate-100">
                    {section.title}
                  </h2>
                  <ul className="space-y-2">
                    {section.links.map((link) => (
                      <li key={link.path}>
                        <Link
                          to={link.path}
                          className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors inline-block hover:translate-x-1 duration-200"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Search Box */}
        <Card className="mt-12 border-0 shadow-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
          <CardContent className="p-8 text-center">
            <h2 className="text-3xl font-bold mb-4">
              Không Tìm Thấy Trang Bạn Cần?
            </h2>
            <p className="text-blue-100 mb-6 text-lg">
              Sử dụng thanh tìm kiếm hoặc liên hệ với chúng tôi để được hỗ trợ
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                to="/sach"
                className="inline-block px-6 py-3 bg-white text-blue-600 rounded-md font-semibold hover:bg-blue-50 transition-colors"
              >
                Tìm Kiếm Sách
              </Link>
              <Link
                to="/lien-he"
                className="inline-block px-6 py-3 bg-white/20 text-white rounded-md font-semibold hover:bg-white/30 transition-colors border border-white/30"
              >
                Liên Hệ Hỗ Trợ
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default UserSitemap;
