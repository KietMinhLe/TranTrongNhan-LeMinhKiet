import { useState } from "react";
import {
  Calendar,
  User,
  ArrowRight,
  Eye,
  Clock,
  Tag,
  BookOpen,
  TrendingUp,
  Award,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { Card, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";

type NewsArticle = {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  author: string;
  authorAvatar?: string;
  image: string;
  category: string;
  tags: string[];
  views: number;
  readTime: number;
  featured?: boolean;
};

const UserTrangTinTuc = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>("Tất cả");

  const categories = ["Tất cả", "Sự kiện", "Khuyến mãi", "Sách mới", "Tin tức"];

  const news: NewsArticle[] = [
    {
      id: 1,
      title:
        "BookStore Khai Trương Chi Nhánh Mới Tại Hà Nội - Không Gian Đọc Sách Hiện Đại",
      excerpt:
        "Chúng tôi vui mừng thông báo khai trương chi nhánh mới tại trung tâm Hà Nội với hơn 5,000 đầu sách đa dạng, không gian đọc sách hiện đại và nhiều tiện ích mới.",
      content:
        "Chi nhánh mới tại số 123 phố Tràng Tiền, Hoàn Kiếm, Hà Nội được thiết kế với không gian rộng rãi hơn 500m², chia thành nhiều khu vực chuyên biệt: khu sách văn học, sách khoa học, sách thiếu nhi, và không gian đọc sách yên tĩnh. Chi nhánh này cũng được trang bị hệ thống tìm kiếm thông minh, giúp khách hàng dễ dàng tìm được cuốn sách mình yêu thích.",
      date: "15/01/2024",
      author: "Nguyễn Văn An",
      category: "Sự kiện",
      tags: ["Khai trương", "Hà Nội", "Chi nhánh mới"],
      views: 1250,
      readTime: 5,
      featured: true,
      image:
        "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=800&h=500&fit=crop",
    },
    {
      id: 2,
      title: "Chương Trình Khuyến Mãi Đặc Biệt Tháng 12 - Giảm Giá Lên Đến 50%",
      excerpt:
        "Giảm giá lên đến 50% cho tất cả các đầu sách văn học và kinh tế trong tháng 12. Đặc biệt, mua 2 tặng 1 cho các bộ sách bestseller.",
      content:
        "Chương trình khuyến mãi đặc biệt diễn ra từ ngày 1/12 đến 31/12/2024. Áp dụng cho tất cả các đầu sách văn học, kinh tế, và sách kỹ năng. Khách hàng còn được tặng kèm bookmark độc quyền và voucher giảm giá 10% cho lần mua tiếp theo.",
      date: "01/12/2024",
      author: "Trần Thị Bình",
      category: "Khuyến mãi",
      tags: ["Khuyến mãi", "Giảm giá", "Tháng 12"],
      views: 3420,
      readTime: 3,
      image:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=500&fit=crop",
    },
    {
      id: 3,
      title:
        'Ra Mắt Bộ Sách Mới: "Tủ Sách Tri Thức" - 20 Cuốn Sách Được Chọn Lọc',
      excerpt:
        "Bộ sách gồm 20 cuốn về các chủ đề khoa học, lịch sử và văn hóa được chọn lọc kỹ lưỡng từ các tác giả nổi tiếng trong và ngoài nước.",
      content:
        "Tủ Sách Tri Thức là bộ sách được biên soạn công phu, bao gồm các tác phẩm nổi tiếng về khoa học tự nhiên, lịch sử Việt Nam, văn hóa dân tộc, và tri thức nhân loại. Mỗi cuốn sách đều được minh họa đẹp mắt, in ấn chất lượng cao trên giấy không độc hại.",
      date: "20/11/2024",
      author: "Lê Minh Cường",
      category: "Sách mới",
      tags: ["Sách mới", "Tủ sách tri thức", "Ra mắt"],
      views: 2890,
      readTime: 4,
      image:
        "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&h=500&fit=crop",
    },
    {
      id: 4,
      title:
        "Hội Sách Online 2024 - Sự Kiện Lớn Nhất Năm Với Hàng Ngàn Đầu Sách",
      excerpt:
        "Tham gia hội sách online với hàng ngàn đầu sách giảm giá và nhiều hoạt động thú vị như giao lưu với tác giả, workshop đọc sách, và minigame có thưởng.",
      content:
        "Hội Sách Online 2024 diễn ra từ ngày 15/11 đến 30/11 với sự tham gia của hơn 50 nhà xuất bản. Sự kiện bao gồm các hoạt động: giao lưu trực tuyến với các tác giả nổi tiếng, workshop kỹ năng đọc sách hiệu quả, và minigame với giải thưởng là sách miễn phí.",
      date: "10/11/2024",
      author: "Phạm Thị Lan",
      category: "Sự kiện",
      tags: ["Hội sách", "Online", "Sự kiện"],
      views: 4560,
      readTime: 6,
      image:
        "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?w=800&h=500&fit=crop",
    },
    {
      id: 5,
      title: "Top 10 Cuốn Sách Bán Chạy Nhất Năm 2024 - Độc Giả Đã Chọn",
      excerpt:
        "Danh sách 10 cuốn sách được độc giả yêu thích nhất trong năm 2024, từ tiểu thuyết đến sách kỹ năng sống.",
      content:
        "Dựa trên số liệu bán hàng và đánh giá từ độc giả, chúng tôi đã tổng hợp danh sách 10 cuốn sách bán chạy nhất năm 2024. Danh sách bao gồm các thể loại đa dạng: tiểu thuyết, sách kỹ năng, sách khoa học, và sách thiếu nhi.",
      date: "05/12/2024",
      author: "Hoàng Văn Đức",
      category: "Tin tức",
      tags: ["Bestseller", "Top 10", "2024"],
      views: 6780,
      readTime: 5,
      image:
        "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&h=500&fit=crop",
    },
    {
      id: 6,
      title: "Workshop 'Đọc Sách Hiệu Quả' - Kỹ Năng Cho Mọi Độc Giả",
      excerpt:
        "Tham gia workshop miễn phí về kỹ năng đọc sách hiệu quả, được tổ chức bởi các chuyên gia về giáo dục và phát triển bản thân.",
      content:
        "Workshop diễn ra vào Chủ nhật hàng tuần tại chi nhánh trung tâm. Chương trình bao gồm: phương pháp đọc nhanh, cách ghi nhớ nội dung, và kỹ thuật phân tích sách. Workshop hoàn toàn miễn phí và phù hợp với mọi lứa tuổi.",
      date: "28/11/2024",
      author: "Vũ Thị Hoa",
      category: "Sự kiện",
      tags: ["Workshop", "Kỹ năng", "Miễn phí"],
      views: 1890,
      readTime: 4,
      image:
        "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?w=800&h=500&fit=crop",
    },
    {
      id: 7,
      title: "Ra Mắt Ứng Dụng BookStore Mobile - Mua Sách Mọi Lúc Mọi Nơi",
      excerpt:
        "Ứng dụng BookStore Mobile chính thức ra mắt với nhiều tính năng tiện ích: đặt hàng nhanh, theo dõi đơn hàng, và đọc thử sách.",
      content:
        "Ứng dụng BookStore Mobile được phát triển với giao diện thân thiện, dễ sử dụng. Người dùng có thể tìm kiếm sách, đọc review, xem preview nội dung, và đặt hàng chỉ với vài thao tác. Ứng dụng còn có tính năng thông báo về sách mới và khuyến mãi.",
      date: "22/11/2024",
      author: "Đỗ Minh Tuấn",
      category: "Tin tức",
      tags: ["Ứng dụng", "Mobile", "Công nghệ"],
      views: 3120,
      readTime: 3,
      image:
        "https://images.unsplash.com/photo-1551650975-87deedd944c3?w=800&h=500&fit=crop",
    },
    {
      id: 8,
      title: "Chương Trình 'Đổi Sách Cũ Lấy Sách Mới' - Bảo Vệ Môi Trường",
      excerpt:
        "Tham gia chương trình đổi sách cũ lấy sách mới, góp phần bảo vệ môi trường và lan tỏa văn hóa đọc.",
      content:
        "Chương trình diễn ra từ ngày 1/12 đến 31/12. Khách hàng mang sách cũ còn sử dụng được đến cửa hàng sẽ được giảm giá 20% khi mua sách mới. Sách cũ sẽ được tặng cho các thư viện cộng đồng và trường học vùng sâu vùng xa.",
      date: "18/11/2024",
      author: "Nguyễn Thị Mai",
      category: "Sự kiện",
      tags: ["Đổi sách", "Môi trường", "Từ thiện"],
      views: 2450,
      readTime: 4,
      image:
        "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&h=500&fit=crop",
    },
  ];

  const filteredNews =
    selectedCategory === "Tất cả"
      ? news
      : news.filter((item) => item.category === selectedCategory);

  const featuredNews = news.find((item) => item.featured) || news[0];
  const regularNews = filteredNews.filter(
    (item) => item.id !== featuredNews.id
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-12 px-4">
      <div className="container mx-auto max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 mb-4">
            <BookOpen className="h-8 w-8 text-blue-600" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Tin Tức & Blog
            </h1>
          </div>
          <p className="text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
            Cập nhật những tin tức mới nhất, sự kiện và bài viết hay từ
            BookStore
          </p>
        </div>

        {/* Categories Filter */}
        <div className="flex flex-wrap gap-3 mb-8 justify-center">
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              onClick={() => setSelectedCategory(category)}
              className={`transition-all ${
                selectedCategory === category
                  ? "bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                  : "bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700"
              }`}
            >
              {category}
            </Button>
          ))}
        </div>

        {/* Featured Post */}
        {selectedCategory === "Tất cả" && (
          <Card className="mb-12 border-0 shadow-2xl overflow-hidden bg-white dark:bg-slate-900">
            <div className="grid md:grid-cols-2 gap-0">
              <div className="relative h-64 md:h-auto overflow-hidden">
                <img
                  src={featuredNews.image}
                  alt={featuredNews.title}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-110"
                />
                <div className="absolute top-4 left-4">
                  <Badge className="bg-blue-600 text-white px-3 py-1">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Nổi bật
                  </Badge>
                </div>
              </div>
              <CardContent className="p-8 flex flex-col justify-center">
                <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400 mb-4 flex-wrap">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {featuredNews.date}
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {featuredNews.author}
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="h-4 w-4" />
                    {featuredNews.views.toLocaleString()} lượt xem
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {featuredNews.readTime} phút đọc
                  </div>
                </div>
                <Badge variant="outline" className="w-fit mb-3">
                  {featuredNews.category}
                </Badge>
                <h2 className="text-3xl font-bold mb-4 text-slate-900 dark:text-slate-100 leading-tight">
                  {featuredNews.title}
                </h2>
                <p className="text-slate-700 dark:text-slate-300 mb-6 leading-relaxed text-lg">
                  {featuredNews.excerpt}
                </p>
                <div className="flex flex-wrap gap-2 mb-4">
                  {featuredNews.tags.map((tag, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </Badge>
                  ))}
                </div>
                <Button className="w-fit bg-blue-600 hover:bg-blue-700">
                  Đọc bài viết
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </div>
          </Card>
        )}

        {/* Regular News Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {regularNews.map((item) => (
            <Card
              key={item.id}
              className="border-0 shadow-lg bg-white dark:bg-slate-900 hover:shadow-2xl transition-all duration-300 overflow-hidden group cursor-pointer"
            >
              <div className="relative h-48 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                <div className="absolute top-3 left-3">
                  <Badge className="bg-white/90 text-slate-900 hover:bg-white">
                    {item.category}
                  </Badge>
                </div>
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="flex items-center gap-3 text-white text-xs">
                    <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded">
                      <Eye className="h-3 w-3" />
                      {item.views.toLocaleString()}
                    </div>
                    <div className="flex items-center gap-1 bg-black/40 px-2 py-1 rounded">
                      <Clock className="h-3 w-3" />
                      {item.readTime} phút
                    </div>
                  </div>
                </div>
              </div>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400 mb-3">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {item.date}
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {item.author}
                  </div>
                </div>
                <h3 className="text-lg font-bold mb-3 text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                  {item.title}
                </h3>
                <p className="text-slate-700 dark:text-slate-300 mb-4 leading-relaxed text-sm line-clamp-3">
                  {item.excerpt}
                </p>
                <div className="flex flex-wrap gap-1 mb-4">
                  {item.tags.slice(0, 2).map((tag, idx) => (
                    <Badge key={idx} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  className="p-0 h-auto text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 group/btn w-full justify-start"
                >
                  Đọc thêm
                  <ArrowRight className="ml-2 h-4 w-4 group-hover/btn:translate-x-1 transition-transform" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Newsletter */}
        <Card className="border-0 shadow-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white overflow-hidden relative">
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              backgroundRepeat: "repeat",
            }}
          ></div>
          <CardContent className="p-8 text-center relative z-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-4">Đăng Ký Nhận Tin</h2>
            <p className="text-blue-100 mb-6 text-lg max-w-md mx-auto">
              Nhận thông tin về sách mới, khuyến mãi đặc biệt và sự kiện độc
              quyền từ BookStore
            </p>
            <div className="flex gap-3 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Nhập email của bạn"
                className="flex-1 px-4 py-3 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-white shadow-lg"
              />
              <Button
                variant="outline"
                className="bg-white text-blue-600 hover:bg-blue-50 border-0 shadow-lg px-6"
              >
                Đăng Ký
              </Button>
            </div>
            <p className="text-blue-200 text-sm mt-4">
              Chúng tôi cam kết không spam. Bạn có thể hủy đăng ký bất cứ lúc
              nào.
            </p>
          </CardContent>
        </Card>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12">
          <Card className="border-0 shadow-lg bg-white dark:bg-slate-900 text-center p-6">
            <TrendingUp className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              50+
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Bài viết
            </div>
          </Card>
          <Card className="border-0 shadow-lg bg-white dark:bg-slate-900 text-center p-6">
            <Eye className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              25K+
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Lượt xem
            </div>
          </Card>
          <Card className="border-0 shadow-lg bg-white dark:bg-slate-900 text-center p-6">
            <Award className="h-8 w-8 text-purple-600 mx-auto mb-2" />
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              100+
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Độc giả
            </div>
          </Card>
          <Card className="border-0 shadow-lg bg-white dark:bg-slate-900 text-center p-6">
            <ShoppingBag className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <div className="text-3xl font-bold text-slate-900 dark:text-slate-100">
              12
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Sự kiện
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UserTrangTinTuc;
