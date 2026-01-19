import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardTitle,
  CardDescription,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import {
  Heart,
  Trash2,
  ShoppingCart,
  ArrowLeft,
  Loader2,
  BookOpen,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import {
  getYeuThichByKhachHangId,
  removeYeuThich,
  removeAllYeuThich,
  type YeuThich,
} from "../../services/yeuThichService";
import { createChiTietGioHang } from "../../services/chiTietGioHangService";
import { useUserAuth } from "../../hooks/useUserAuth";
import { getApiBaseUrl } from "../../utils/apiConfig";
import { useCart } from "../../hooks/useCartContext";
import {
  getTacGiaNames,
  getTacGiaIds,
  type Sach,
} from "../../services/sachService";
import { getBookSlug } from "../../lib/utils";

const UserYeuThich = () => {
  const navigate = useNavigate();
  const { user } = useUserAuth();
  const { gioHangId, refreshCart } = useCart();
  const [yeuThichList, setYeuThichList] = useState<YeuThich[]>([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState<number | null>(null);
  const [addingToCart, setAddingToCart] = useState<number | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadYeuThich();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadYeuThich = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const data = await getYeuThichByKhachHangId(user.id);
      setYeuThichList(data);
    } catch (error) {
      console.error("Error loading favorites:", error);
      toast.error("Không thể tải danh sách yêu thích");
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (yeuThichId: number, sachId: number) => {
    if (!user?.id) return;

    setRemoving(yeuThichId);
    try {
      await removeYeuThich({
        khach_hang_id: user.id,
        sach_id: sachId,
      });
      toast.success("Đã xóa khỏi danh sách yêu thích");
      await loadYeuThich();
    } catch (error) {
      console.error("Error removing favorite:", error);
      toast.error("Không thể xóa khỏi danh sách yêu thích");
    } finally {
      setRemoving(null);
    }
  };

  const handleRemoveAll = async () => {
    if (!user?.id) return;

    if (!confirm("Bạn có chắc chắn muốn xóa tất cả sách yêu thích?")) {
      return;
    }

    try {
      await removeAllYeuThich(user.id);
      toast.success("Đã xóa tất cả sách yêu thích");
      await loadYeuThich();
    } catch (error) {
      console.error("Error removing all favorites:", error);
      toast.error("Không thể xóa tất cả sách yêu thích");
    }
  };

  const handleAddToCart = async (sach: YeuThich["sach"]) => {
    if (!sach || !gioHangId) {
      toast.error("Vui lòng đăng nhập để thêm vào giỏ hàng");
      return;
    }

    setAddingToCart(sach.sach_id);
    try {
      await createChiTietGioHang({
        gio_hang_id: gioHangId,
        sach_id: sach.sach_id,
        so_luong: 1,
      });
      toast.success("Đã thêm vào giỏ hàng");
      await refreshCart();
      // Phát sự kiện để các component khác cập nhật
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error adding to cart:", error);
      toast.error("Không thể thêm vào giỏ hàng");
    } finally {
      setAddingToCart(null);
    }
  };

  const formatPrice = (price: number | string) => {
    const numPrice = typeof price === "string" ? parseFloat(price) : price;
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(numPrice);
  };

  // Helper function để lấy URL ảnh sách (ưu tiên anhsach, nếu không có thì dùng anh_bia_url)
  const getBookImageUrl = (book: Sach) => {
    // Ưu tiên ảnh từ anhsach array (ảnh đầu tiên)
    if (book.anhsach && book.anhsach.length > 0 && book.anhsach[0]?.url) {
      const url = book.anhsach[0].url;
      if (url.startsWith("http")) return url;
      const apiBaseUrl = getApiBaseUrl();
      return `${apiBaseUrl}${url}`;
    }
    // Nếu không có anhsach, dùng anh_bia_url
    if (book.anh_bia_url) {
      if (book.anh_bia_url.startsWith("http")) return book.anh_bia_url;
      const apiBaseUrl = getApiBaseUrl();
      return `${apiBaseUrl}${book.anh_bia_url}`;
    }
    // Mặc định trả về placeholder
    return "https://via.placeholder.com/300x400/3b82f6/ffffff?text=No+Image";
  };

  const handleViewDetails = (book: Sach) =>
    navigate(`/sach/${getBookSlug(book)}`);

  // Component BookCard giống trang chủ
  const BookCard = ({
    book,
    yeuThichId,
  }: {
    book: Sach;
    yeuThichId: number;
  }) => {
    const isLowStock = (book.so_luong || 0) < 5;
    const discount =
      book.gia_bia > book.gia_ban
        ? Math.round(((book.gia_bia - book.gia_ban) / book.gia_bia) * 100)
        : 0;
    const nhaxuatban = book.sach_nhaxuatban?.[0]?.nhaxuatban;

    return (
      <div className="transform transition-all duration-300 hover:scale-[1.03] hover:-translate-y-1 active:scale-[0.98] h-full">
        <Card className="h-full flex flex-col border-0 bg-gradient-to-br from-white to-gray-50/50 shadow-md hover:shadow-xl hover:shadow-blue-200/50 transition-all duration-300 rounded-xl overflow-hidden group backdrop-blur-sm">
          {/* Hình ảnh sách */}
          <div
            className="relative overflow-hidden aspect-[3/4] bg-gradient-to-br from-gray-100 via-gray-50 to-white flex-shrink-0"
            onClick={() => handleViewDetails(book)}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent z-0"></div>
            <img
              src={getBookImageUrl(book)}
              alt={book.ten_sach}
              className="w-full h-full object-contain transition-all duration-500 group-hover:scale-110 group-hover:brightness-105 p-2 relative z-10"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://via.placeholder.com/300x400/3b82f6/ffffff?text=No+Image";
              }}
            />
            {/* Badge giảm giá */}
            {discount > 0 && (
              <div className="absolute top-2 left-2 z-20">
                <Badge className="bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg text-[10px] px-2 py-0.5 font-bold rounded-full border-2 border-white/50 backdrop-blur-sm">
                  -{discount}%
                </Badge>
              </div>
            )}
            {/* Badge sắp hết */}
            {isLowStock && (
              <div className="absolute top-2 right-2 z-20">
                <Badge
                  variant="destructive"
                  className="shadow-lg text-[10px] px-2 py-0.5 rounded-full border-2 border-white/50 backdrop-blur-sm"
                >
                  Sắp hết
                </Badge>
              </div>
            )}
            {/* Nút xóa - Hiện khi hover */}
            <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Button
                variant="destructive"
                size="icon"
                className="h-8 w-8 rounded-full bg-white/90 hover:bg-red-500 shadow-lg backdrop-blur-sm"
                onClick={async (e) => {
                  e.stopPropagation();
                  await handleRemove(yeuThichId, book.sach_id);
                }}
                disabled={removing === yeuThichId}
              >
                {removing === yeuThichId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </Button>
            </div>
            {/* Overlay khi hover */}
            <div className="absolute inset-0 bg-gradient-to-t from-blue-500/0 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
          </div>

          {/* Nội dung sách */}
          <CardContent className="flex flex-col gap-2 px-3 pt-3 pb-3 flex-shrink-0 flex-grow bg-white/80 backdrop-blur-sm">
            <div className="flex flex-col gap-1.5 flex-grow">
              <CardTitle
                className="text-xs line-clamp-2 font-bold text-gray-900 group-hover:text-blue-600 transition-colors leading-tight min-h-[2.5rem] bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text group-hover:from-blue-600 group-hover:to-blue-500"
                onClick={() => handleViewDetails(book)}
              >
                {book.ten_sach}
              </CardTitle>
              <CardDescription
                className="text-[10px] text-gray-600 flex items-center gap-1.5 line-clamp-2 font-medium"
                onClick={(e) => {
                  e.stopPropagation();
                  const authorIds = getTacGiaIds(book);
                  if (authorIds.length > 0) {
                    navigate(`/sach?tac-gia=${authorIds[0]}`);
                  }
                }}
              >
                <span className="text-blue-500 text-xs flex-shrink-0">✍️</span>
                <span className="truncate">
                  {getTacGiaNames(book).length > 0
                    ? getTacGiaNames(book).join(", ")
                    : "Chưa có"}
                </span>
              </CardDescription>
              {nhaxuatban && (
                <CardDescription className="text-[10px] text-gray-500 flex items-center gap-1.5 line-clamp-1 font-medium">
                  <span className="text-purple-500 text-xs flex-shrink-0">
                    📚
                  </span>
                  <span className="truncate">
                    {nhaxuatban.ten_nha_xuat_ban}
                  </span>
                </CardDescription>
              )}
            </div>

            {/* Phần giá sách */}
            <div className="flex flex-col gap-1 mt-auto pt-2 border-t border-gray-100">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-pink-500">
                  {formatPrice(book.gia_ban)}
                </span>
                {book.gia_bia > book.gia_ban && (
                  <span className="text-[10px] text-gray-400 line-through font-medium">
                    {formatPrice(book.gia_bia)}
                  </span>
                )}
              </div>

              {/* Nút xem và thêm vào giỏ hàng */}
              <div className="flex gap-1.5 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-2 border-blue-200 text-blue-600 hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 hover:border-blue-400 hover:text-blue-700 text-[10px] h-7 px-2 rounded-lg transition-all duration-200 font-semibold shadow-sm hover:shadow-md"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleViewDetails(book);
                  }}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Xem
                </Button>
                <Button
                  size="sm"
                  className="flex-1 bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 hover:from-blue-600 hover:via-blue-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg text-[10px] h-7 px-2 rounded-lg transition-all duration-200 font-semibold border-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(book);
                  }}
                  disabled={
                    (book.so_luong || 0) === 0 ||
                    addingToCart === book.sach_id ||
                    !gioHangId
                  }
                >
                  {addingToCart === book.sach_id ? (
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  ) : (
                    <ShoppingCart className="w-3 h-3 mr-1" />
                  )}
                  Thêm
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
        <div className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-slate-600 dark:text-slate-400">
                Vui lòng đăng nhập để xem danh sách yêu thích
              </p>
              <Button onClick={() => navigate("/dang-nhap")} className="mt-4">
                Đăng nhập
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-950">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Tiêu đề */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              onClick={() => navigate(-1)}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </Button>
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-red-500 fill-red-500" />
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                Sách yêu thích
              </h1>
            </div>
          </div>
          {yeuThichList.length > 0 && (
            <Button
              variant="destructive"
              onClick={handleRemoveAll}
              className="gap-2"
            >
              <Trash2 className="h-4 w-4" />
              Xóa tất cả
            </Button>
          )}
        </div>

        {/* Nội dung */}
        {loading ? (
          <Card>
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center gap-3">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
                <p className="text-slate-600 dark:text-slate-400">
                  Đang tải danh sách yêu thích...
                </p>
              </div>
            </CardContent>
          </Card>
        ) : yeuThichList.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center space-y-4">
                <Heart className="h-16 w-16 mx-auto text-slate-300 dark:text-slate-700" />
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Chưa có sách yêu thích
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 mb-4">
                    Hãy thêm sách vào danh sách yêu thích để xem lại sau
                  </p>
                  <Button onClick={() => navigate("/sach")}>
                    <BookOpen className="h-4 w-4 mr-2" />
                    Khám phá sách
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4">
            {yeuThichList.map((item) => {
              const sach = item.sach;
              if (!sach) return null;

              return (
                <BookCard
                  key={item.yeu_thich_id}
                  book={sach}
                  yeuThichId={item.yeu_thich_id}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserYeuThich;
