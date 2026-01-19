import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useUserAuth } from "../../hooks/useUserAuth";
import {
  getAllDonHang,
  getDonHangById,
  deleteDonHang,
  cancelDonHang,
  type DonHang,
  type ChiTietDonHang,
} from "../../services/donHangService";
import { searchSach, type Sach } from "../../services/sachService";
import { createChiTietGioHang, deleteChiTietGioHang, getChiTietGioHangByGioHangId, updateChiTietGioHang, type ChiTietGioHang } from "../../services/chiTietGioHangService";
import { getOrCreateGioHang } from "../../services/gioHangService";
import { useCart } from "../../hooks/useCartContext";
import { getApiBaseUrl } from "../../utils/apiConfig";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import {
  ShoppingBag,
  ArrowLeft,
  Loader2,
  Package,
  Truck,
  CheckCircle2,
  XCircle,
  Clock,
  Eye,
  Search,
  Filter,
  MapPin,
  CreditCard,
  Phone,
  Mail,
  Calendar,
  FileText,
  Receipt,
  RefreshCw,
  User as UserIcon,
  Sparkles,
  Star,
  MessageSquare,
} from "lucide-react";
import { toast } from "sonner";
import ModalDanhGia from "../../components/ModalDanhGia";
import {
  getDanhGiaBySachId,
  type DanhGia,
} from "../../services/danhGiaService";

const UserOrders = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useUserAuth();
  const { refreshCart, gioHangId } = useCart();
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<DonHang[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<DonHang[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<DonHang | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [danhGiaModalOpen, setDanhGiaModalOpen] = useState(false);
  const [selectedSachForReview, setSelectedSachForReview] = useState<{
    sachId: number;
    donHangId: number;
    sachTen?: string;
  } | null>(null);
  const [existingDanhGia, setExistingDanhGia] = useState<DanhGia | null>(null);
  // Map key: `${sach_id}_${don_hang_id}` -> DanhGia
  const [productReviews, setProductReviews] = useState<Map<string, DanhGia>>(
    new Map()
  );
  const [cancellingOrderId, setCancellingOrderId] = useState<number | null>(
    null
  );

  // Trạng thái tìm kiếm trực tiếp
  interface SearchResult {
    order: DonHang;
    item: {
      chi_tiet_don_hang_id?: number;
      sach?:
        | {
            sach_id: number;
            ten_sach: string;
            anh_bia_url?: string | null;
            anhsach?: Array<{ url: string }>;
          }
        | Sach
        | null;
      so_luong: number;
      gia_luc_mua: number;
    };
  }
  const [liveResults, setLiveResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest(".search-container")) {
        setShowResults(false);
      }
    };

    if (showResults) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [showResults]);

  // Load đánh giá cho các sản phẩm trong đơn hàng
  const loadProductReviews = useCallback(
    async (order: DonHang, updateMap?: Map<string, DanhGia>) => {
      if (!order.chitietdonhang || order.chitietdonhang.length === 0)
        return updateMap || new Map();

      const reviewsMap = updateMap || new Map<string, DanhGia>();

      try {
        // Tải đánh giá cho từng sản phẩm
        const reviewPromises = order.chitietdonhang.map(async (item) => {
          if (item.sach_id) {
            try {
              const reviewData = await getDanhGiaBySachId(item.sach_id);
              // Tìm đánh giá của user cho sản phẩm này trong đơn hàng này
              const userReview = reviewData.danh_gia.find(
                (dg) =>
                  dg.don_hang_id === order.don_hang_id &&
                  dg.khach_hang_id === user?.id
              );
              if (userReview) {
                // Key là sach_id_don_hang_id để phân biệt cùng sản phẩm ở các đơn hàng khác nhau
                const key = `${item.sach_id}_${order.don_hang_id}`;
                reviewsMap.set(key, userReview);
              }
            } catch (error) {
              console.error(
                `Error loading review for sach ${item.sach_id}:`,
                error
              );
            }
          }
        });

        await Promise.all(reviewPromises);
        if (!updateMap) {
          setProductReviews(reviewsMap);
        }
        return reviewsMap;
      } catch (error) {
        console.error("Error loading product reviews:", error);
        return reviewsMap;
      }
    },
    [user]
  );

  // Load đánh giá cho tất cả đơn hàng đã hoàn thành
  const loadAllProductReviews = useCallback(
    async (ordersList: DonHang[]) => {
      const allReviewsMap = new Map<string, DanhGia>();

      // Chỉ tải đánh giá cho các đơn hàng đã hoàn thành hoặc đã giao hàng
      const completedOrders = ordersList.filter(
        (order) =>
          order.trang_thai === "Đã giao hàng" ||
          order.trang_thai === "Hoàn thành"
      );

      for (const order of completedOrders) {
        await loadProductReviews(order, allReviewsMap);
      }

      setProductReviews(allReviewsMap);
    },
    [loadProductReviews]
  );

  // Hàm load đơn hàng - sử dụng useCallback để đảm bảo hàm không thay đổi reference
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      console.log("Loading orders for user:", user);
      console.log("User ID:", user?.id);

      const allOrders = await getAllDonHang();
      console.log("All orders from API:", allOrders);
      console.log("Total orders:", allOrders.length);

      // Filter orders by current user
      // So sánh theo khach_hang_id hoặc email/sdt nếu khach_hang_id = null
      const userOrders = allOrders.filter((order) => {
        const orderKhachHangId = order.khach_hang_id
          ? Number(order.khach_hang_id)
          : null;
        const userId = user?.id ? Number(user.id) : null;

        // Nếu có khach_hang_id, so sánh trực tiếp
        if (orderKhachHangId !== null && userId !== null) {
          const match = orderKhachHangId === userId;
          console.log("Comparing by khach_hang_id:", {
            orderId: order.don_hang_id,
            orderKhachHangId,
            userId,
            match,
          });
          return match;
        }

        // Nếu không có khach_hang_id, so sánh theo email hoặc số điện thoại
        if (orderKhachHangId === null && user) {
          const emailMatch =
            order.email_nguoi_nhan &&
            user.email &&
            order.email_nguoi_nhan.toLowerCase() === user.email.toLowerCase();
          const phoneMatch =
            order.sdt_nguoi_nhan &&
            user.so_dien_thoai &&
            order.sdt_nguoi_nhan === user.so_dien_thoai;

          const match = emailMatch || phoneMatch;
          console.log("Comparing by email/phone:", {
            orderId: order.don_hang_id,
            orderEmail: order.email_nguoi_nhan,
            userEmail: user.email,
            orderPhone: order.sdt_nguoi_nhan,
            userPhone: user.so_dien_thoai,
            emailMatch,
            phoneMatch,
            match,
          });
          return match;
        }

        return false;
      });

      console.log("Filtered user orders:", userOrders);
      console.log("User orders count:", userOrders.length);

      // Sort by date (newest first)
      userOrders.sort((a, b) => {
        const dateA = a.ngay_dat_hang ? new Date(a.ngay_dat_hang).getTime() : 0;
        const dateB = b.ngay_dat_hang ? new Date(b.ngay_dat_hang).getTime() : 0;
        return dateB - dateA;
      });

      setOrders(userOrders);
      setFilteredOrders(userOrders);

      // Tự động xóa sản phẩm khỏi giỏ hàng cho các đơn hàng đã được xác nhận (VNPay/SePay)
      if (userOrders.length > 0 && gioHangId) {
        const confirmedOrders = userOrders.filter(
          (order) => order.trang_thai === "Đã xác nhận"
        );
        
        // Xóa sản phẩm cho các đơn hàng đã xác nhận (chỉ xóa một lần)
        for (const order of confirmedOrders) {
          deleteCartItemsForConfirmedOrder(order.don_hang_id);
        }
      }

      // Load đánh giá cho các đơn hàng đã hoàn thành
      if (userOrders.length > 0) {
        loadAllProductReviews(userOrders);
      }

      if (userOrders.length === 0 && allOrders.length > 0) {
        console.warn(
          "No orders found for user, but there are orders in system"
        );
        console.warn("User ID:", user?.id);
        console.warn(
          "Sample order khach_hang_id:",
          allOrders[0]?.khach_hang_id
        );
      }
    } catch (error) {
      console.error("Error loading orders:", error);
      toast.error("Không thể tải danh sách đơn hàng");
    } finally {
      setLoading(false);
    }
  }, [user, loadAllProductReviews]); // Thêm user và loadAllProductReviews vào dependency array

  // Hàm xóa sản phẩm khỏi giỏ hàng khi đơn hàng đã được xác nhận
  const deleteCartItemsForConfirmedOrder = async (orderId: number) => {
    try {
      // Kiểm tra xem đã xóa sản phẩm cho đơn hàng này chưa (tránh xóa nhiều lần)
      const deletedOrdersKey = `deleted_cart_items_orders`;
      const deletedOrders = JSON.parse(
        sessionStorage.getItem(deletedOrdersKey) || "[]"
      ) as number[];
      
      if (deletedOrders.includes(orderId)) {
        // Đã xóa rồi, không cần xóa lại
        return;
      }

      // Bước 1: Thử lấy từ sessionStorage
      const pendingOrderKey = `pending_order_${orderId}`;
      const pendingOrderData = sessionStorage.getItem(pendingOrderKey);
      let itemsToDelete: number[] = [];
      
      if (pendingOrderData) {
        const pendingOrder = JSON.parse(pendingOrderData);
        if (pendingOrder.items && pendingOrder.items.length > 0) {
          itemsToDelete = pendingOrder.items
            .filter((item: { chi_tiet_gio_hang_id?: number }) => 
              item.chi_tiet_gio_hang_id && item.chi_tiet_gio_hang_id > 0
            )
            .map((item: { chi_tiet_gio_hang_id: number }) => item.chi_tiet_gio_hang_id);
        }
        sessionStorage.removeItem(pendingOrderKey);
      }
      
      // Bước 2: Nếu không có trong sessionStorage, lấy từ đơn hàng
      if (itemsToDelete.length === 0 && gioHangId) {
        try {
          const orderData = await getDonHangById(orderId);
          
          if (orderData && orderData.chitietdonhang && orderData.chitietdonhang.length > 0) {
            const cartItems = await getChiTietGioHangByGioHangId(gioHangId);
            
            for (const orderItem of orderData.chitietdonhang) {
              const matchingCartItems = cartItems.filter(
                (cartItem) => 
                  cartItem.sach_id === orderItem.sach_id &&
                  cartItem.so_luong === orderItem.so_luong
              );
              
              for (const matchingItem of matchingCartItems) {
                if (!itemsToDelete.includes(matchingItem.chi_tiet_gio_hang_id)) {
                  itemsToDelete.push(matchingItem.chi_tiet_gio_hang_id);
                }
              }
            }
          }
        } catch (orderError) {
          console.error("Error getting order data:", orderError);
        }
      }
      
      // Bước 3: Xóa các sản phẩm
      if (itemsToDelete.length > 0) {
        const deletePromises = itemsToDelete.map((itemId) => 
          deleteChiTietGioHang(itemId)
        );
        
        await Promise.all(deletePromises);
        await refreshCart();
        window.dispatchEvent(new Event("cartUpdated"));
        
        // Đánh dấu đã xóa cho đơn hàng này
        deletedOrders.push(orderId);
        sessionStorage.setItem(deletedOrdersKey, JSON.stringify(deletedOrders));
        
        console.log(`Đã tự động xóa ${itemsToDelete.length} sản phẩm khỏi giỏ hàng cho đơn hàng ${orderId} (Đã xác nhận)`);
      }
    } catch (error) {
      console.error("Error deleting cart items for confirmed order:", error);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/dang-nhap");
      return;
    }
    loadOrders();

    // Xử lý kết quả trả về từ thanh toán
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get("status");
    const transactionNo = urlParams.get("transactionNo");
    const responseCode = urlParams.get("responseCode");
    const errorMessage = urlParams.get("message");

    if (paymentStatus) {
      if (paymentStatus === "success") {
        toast.success(
          `Thanh toán thành công! Mã giao dịch: ${transactionNo || "N/A"}`
        );
        
        // Xóa sản phẩm khỏi giỏ hàng khi thanh toán thành công
        const orderIdParam = urlParams.get("orderId");
        if (orderIdParam) {
          const orderId = parseInt(orderIdParam);
          // Tạo async function để xóa sản phẩm khỏi giỏ hàng
          const deleteCartItemsAfterPayment = async () => {
            const MAX_RETRIES = 5; // Tăng số lần retry lên 5
            const RETRY_DELAY_MS = 1500; // Tăng delay lên 1.5 giây
            
            for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
              try {
                // Đợi một chút để đảm bảo backend đã cập nhật trạng thái đơn hàng
                if (attempt === 0) {
                  await new Promise(resolve => setTimeout(resolve, 1000)); // Đợi 1 giây lần đầu
                } else {
                  await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS));
                }
                
                // Lấy đơn hàng mới nhất từ backend (sau khi đã cập nhật trạng thái)
                const orderData = await getDonHangById(orderId);
                
                // CHỈ xóa sản phẩm khi trạng thái đã là "Đã xác nhận"
                if (orderData.trang_thai !== "Đã xác nhận") {
                  console.log(`[Attempt ${attempt + 1}/${MAX_RETRIES}] Đơn hàng ${orderId} chưa được cập nhật trạng thái (hiện tại: "${orderData.trang_thai}"), đợi thêm...`);
                  if (attempt < MAX_RETRIES - 1) {
                    continue; // Retry
                  } else {
                    console.error(`❌ Đơn hàng ${orderId} vẫn chưa được cập nhật trạng thái sau ${MAX_RETRIES} lần thử. Không xóa sản phẩm khỏi giỏ hàng.`);
                    toast.error("Không thể xác nhận trạng thái đơn hàng. Vui lòng làm mới trang.");
                    return; // Thoát nếu không thể xác nhận trạng thái
                  }
                }
                
                // Đã xác nhận trạng thái là "Đã xác nhận", tiếp tục xóa sản phẩm
                console.log(`✅ Đơn hàng ${orderId} đã được cập nhật trạng thái thành "Đã xác nhận". Bắt đầu xóa sản phẩm khỏi giỏ hàng...`);
                
                let itemsToDelete: number[] = [];
                
                // Bước 1: Thử lấy chi_tiet_gio_hang_id từ sessionStorage trước (ưu tiên)
                const pendingOrderKey = `pending_order_${orderId}`;
                const pendingOrderData = sessionStorage.getItem(pendingOrderKey);
                
                if (pendingOrderData) {
                  try {
                    const pendingOrder = JSON.parse(pendingOrderData);
                    // Lấy các chi_tiet_gio_hang_id từ sessionStorage
                    if (pendingOrder.items && pendingOrder.items.length > 0) {
                      itemsToDelete = pendingOrder.items
                        .filter((item: { chi_tiet_gio_hang_id?: number }) => 
                          item.chi_tiet_gio_hang_id && item.chi_tiet_gio_hang_id > 0
                        )
                        .map((item: { chi_tiet_gio_hang_id: number }) => item.chi_tiet_gio_hang_id);
                      console.log(`📦 Tìm thấy ${itemsToDelete.length} sản phẩm từ sessionStorage để xóa`);
                    }
                  } catch (parseError) {
                    console.error("Error parsing pending order data:", parseError);
                  }
                  // Xóa thông tin pending khỏi sessionStorage
                  sessionStorage.removeItem(pendingOrderKey);
                }
                
                // Bước 2: Nếu không có trong sessionStorage hoặc không đủ, lấy từ đơn hàng và so sánh với giỏ hàng
                if (itemsToDelete.length === 0 && gioHangId && orderData.chitietdonhang && orderData.chitietdonhang.length > 0) {
                  try {
                    // Lấy tất cả sản phẩm trong giỏ hàng hiện tại
                    const cartItems = await getChiTietGioHangByGioHangId(gioHangId);
                    
                    // Tìm các sản phẩm trong giỏ hàng khớp với đơn hàng
                    // So sánh theo sach_id và số lượng
                    for (const orderItem of orderData.chitietdonhang) {
                      if (!orderItem.sach_id) continue;
                      
                      // Tìm các item trong giỏ hàng có cùng sach_id
                      const matchingCartItems = cartItems.filter(
                        (cartItem) => cartItem.sach_id === orderItem.sach_id
                      );
                      
                      // Xóa số lượng tương ứng với đơn hàng
                      let remainingQuantity = orderItem.so_luong;
                      for (const matchingItem of matchingCartItems) {
                        if (remainingQuantity <= 0) break;
                        
                        if (!itemsToDelete.includes(matchingItem.chi_tiet_gio_hang_id)) {
                          // Nếu số lượng trong giỏ hàng <= số lượng cần xóa, xóa toàn bộ item
                          if (matchingItem.so_luong <= remainingQuantity) {
                            itemsToDelete.push(matchingItem.chi_tiet_gio_hang_id);
                            remainingQuantity -= matchingItem.so_luong;
                          } else {
                            // Nếu số lượng trong giỏ hàng > số lượng cần xóa, xóa item (đơn giản hóa)
                            itemsToDelete.push(matchingItem.chi_tiet_gio_hang_id);
                            remainingQuantity = 0;
                          }
                        }
                      }
                    }
                    console.log(`📦 Tìm thấy ${itemsToDelete.length} sản phẩm từ so sánh với giỏ hàng để xóa`);
                  } catch (orderError) {
                    console.error("Error getting order data:", orderError);
                  }
                }
                
                // Bước 3: Xóa các sản phẩm đã tìm được khỏi giỏ hàng
                if (itemsToDelete.length > 0) {
                  const deletePromises = itemsToDelete.map((itemId) => 
                    deleteChiTietGioHang(itemId)
                  );
                  
                  await Promise.all(deletePromises);
                  await refreshCart();
                  window.dispatchEvent(new Event("cartUpdated"));
                  console.log(`✅ Đã xóa ${itemsToDelete.length} sản phẩm khỏi giỏ hàng sau khi thanh toán thành công (Order ID: ${orderId})`);
                  toast.success(`Đã xóa ${itemsToDelete.length} sản phẩm khỏi giỏ hàng`);
                } else {
                  console.warn(`⚠️ Không tìm thấy sản phẩm nào để xóa khỏi giỏ hàng cho đơn hàng ${orderId}`);
                }
                
                return; // Thoát vòng lặp khi đã xử lý thành công
              } catch (error) {
                console.error(`❌ Error deleting cart items after successful payment (attempt ${attempt + 1}/${MAX_RETRIES}):`, error);
                if (attempt < MAX_RETRIES - 1) {
                  // Tiếp tục retry
                  continue;
                } else {
                  // Đã hết số lần retry
                  console.error(`❌ Không thể xóa sản phẩm khỏi giỏ hàng sau ${MAX_RETRIES} lần thử`);
                  toast.error("Có lỗi xảy ra khi xóa sản phẩm khỏi giỏ hàng. Vui lòng kiểm tra lại giỏ hàng.");
                }
              }
            }
          };
          
          // Gọi async function ngay lập tức (không đợi)
          deleteCartItemsAfterPayment();
        }
        
        // Xóa query params khỏi URL
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
        
        // Reload orders ngay lập tức để cập nhật trạng thái cho thanh toán thành công
        // Backend đã cập nhật trạng thái trước khi redirect, nên reload ngay
        const reloadOrdersAfterPayment = async () => {
          const orderIdParam = urlParams.get("orderId");
          if (orderIdParam) {
            const orderId = parseInt(orderIdParam);
            
            // Reload ngay lập tức
            await loadOrders();
            
            // Kiểm tra và reload lại nếu trạng thái chưa đúng
            const checkAndReload = async (attempt: number, maxAttempts: number = 5) => {
              try {
                const orderData = await getDonHangById(orderId);
                console.log(`[Reload Check ${attempt}/${maxAttempts}] Order ${orderId} status: ${orderData.trang_thai}`);
                
                if (orderData.trang_thai === "Đã xác nhận") {
                  console.log(`✅ Order ${orderId} đã được cập nhật thành "Đã xác nhận", reload lại danh sách...`);
                  await loadOrders();
                  // Dispatch event để các component khác biết
                  window.dispatchEvent(new Event("orderUpdated"));
                  return true;
                } else if (attempt < maxAttempts) {
                  // Chưa cập nhật, đợi và thử lại
                  setTimeout(async () => {
                    await checkAndReload(attempt + 1, maxAttempts);
                  }, 1000);
                  return false;
                } else {
                  // Đã hết số lần thử, reload lại một lần nữa
                  console.warn(`⚠️ Order ${orderId} vẫn chưa được cập nhật sau ${maxAttempts} lần thử, reload lại...`);
                  await loadOrders();
                  return false;
                }
              } catch (error) {
                console.error(`Error checking order status (attempt ${attempt}):`, error);
                if (attempt < maxAttempts) {
                  setTimeout(async () => {
                    await checkAndReload(attempt + 1, maxAttempts);
                  }, 1000);
                }
                return false;
              }
            };
            
            // Bắt đầu kiểm tra và reload
            checkAndReload(1, 5);
            
            // Reload lại sau các khoảng thời gian để đảm bảo
            setTimeout(async () => {
              await loadOrders();
            }, 2000);
            
            setTimeout(async () => {
              await loadOrders();
            }, 4000);
          } else {
            // Không có orderId, chỉ reload bình thường
            await loadOrders();
            setTimeout(async () => {
              await loadOrders();
            }, 2000);
          }
        };
        
        reloadOrdersAfterPayment();
      } else if (paymentStatus === "failed") {
        toast.error(`Thanh toán thất bại. Mã lỗi: ${responseCode || "N/A"}`);
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
        // Reload orders để cập nhật trạng thái
        loadOrders();
      } else if (paymentStatus === "cancel" || paymentStatus === "cancelled") {
        // Xử lý khi hủy thanh toán: xóa đơn hàng và khôi phục giỏ hàng
        const orderIdParam = urlParams.get("orderId");
        if (orderIdParam) {
          // Tạo async function để xử lý hủy đơn hàng
          const handleCancel = async () => {
            await handleCancelOrderAndRestoreCart(parseInt(orderIdParam));
            // Không cần reload orders ở đây vì hàm handleCancelOrderAndRestoreCart đã reload và navigate
          };
          handleCancel();
          // Không reload orders ở đây vì sẽ được reload trong handleCancelOrderAndRestoreCart
        } else {
          toast.info("Bạn đã hủy thanh toán");
          // Reload orders nếu không có orderId
          loadOrders();
        }
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
      } else if (paymentStatus === "error") {
        toast.error(`Lỗi thanh toán: ${errorMessage || "Có lỗi xảy ra"}`);
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
        // Reload orders để cập nhật trạng thái
        loadOrders();
      }
    }

    // Lắng nghe sự kiện khi có đơn hàng mới được tạo
    const handleOrderCreated = () => {
      console.log("UserOrders: Nhận được event orderCreated, reloading...");
      loadOrders();
    };

    // Lắng nghe sự kiện khi có đơn hàng được cập nhật (từ admin)
    const handleOrderUpdated = () => {
      console.log("UserOrders: Nhận được event orderUpdated, reloading...");
      // Reload ngay lập tức và reload lại sau 2 giây để đảm bảo trạng thái được cập nhật
      loadOrders();
      setTimeout(() => {
        loadOrders();
      }, 2000);
    };

    // Lắng nghe sự kiện khi có đơn hàng bị xóa
    const handleOrderDeleted = () => {
      console.log("UserOrders: Nhận được event orderDeleted, reloading...");
      loadOrders();
    };

    window.addEventListener("orderCreated", handleOrderCreated);
    window.addEventListener("orderUpdated", handleOrderUpdated);
    window.addEventListener("orderDeleted", handleOrderDeleted);

    // Polling: Tự động reload mỗi 30 giây để đảm bảo dữ liệu luôn được cập nhật
    const pollingInterval = setInterval(() => {
      console.log("UserOrders: Polling reload...");
      loadOrders();
    }, 30000); // 30 giây

    return () => {
      window.removeEventListener("orderCreated", handleOrderCreated);
      window.removeEventListener("orderUpdated", handleOrderUpdated);
      window.removeEventListener("orderDeleted", handleOrderDeleted);
      clearInterval(pollingInterval);
    };
  }, [isAuthenticated, navigate, user, loadOrders]); // Thêm loadOrders vào dependency array

  // Hàm khôi phục giỏ hàng từ đơn hàng
  const restoreCartFromOrder = async (orderData: DonHang) => {
    try {
      if (!orderData.chitietdonhang || orderData.chitietdonhang.length === 0) {
        return;
      }

      // Lấy hoặc tạo giỏ hàng
      let currentGioHangId = gioHangId;
      if (!currentGioHangId) {
        let sessionId = sessionStorage.getItem("session_id");
        if (!sessionId) {
          sessionId = `session_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`;
          sessionStorage.setItem("session_id", sessionId);
        }
        const gioHang = await getOrCreateGioHang(undefined, sessionId);
        localStorage.setItem("gio_hang_id", gioHang.gio_hang_id.toString());
        currentGioHangId = gioHang.gio_hang_id;
      }

      // Lấy danh sách sản phẩm hiện có trong giỏ hàng
      const existingCartItems = await getChiTietGioHangByGioHangId(currentGioHangId!);
      const cartItemsMap = new Map<number, ChiTietGioHang>();
      existingCartItems.forEach((item) => {
        cartItemsMap.set(item.sach_id, item);
      });

      // Khôi phục từng sản phẩm vào giỏ hàng với số lượng đúng như trong đơn hàng
      const restorePromises = orderData.chitietdonhang.map(async (item) => {
        if (item.sach_id && item.so_luong > 0) {
          const existingItem = cartItemsMap.get(item.sach_id);
          
          if (existingItem) {
            // Sản phẩm đã có trong giỏ hàng - cập nhật số lượng (khôi phục đúng số lượng từ đơn hàng)
            // Nếu số lượng hiện tại < số lượng trong đơn hàng, cập nhật lên số lượng trong đơn hàng
            // Nếu số lượng hiện tại >= số lượng trong đơn hàng, giữ nguyên (có thể đã được thêm thủ công)
            const newQuantity = Math.max(existingItem.so_luong, item.so_luong);
            if (newQuantity !== existingItem.so_luong) {
              await updateChiTietGioHang(existingItem.chi_tiet_gio_hang_id, {
                so_luong: newQuantity,
              });
              console.log(`Đã khôi phục số lượng sách ${item.sach_id} từ ${existingItem.so_luong} lên ${newQuantity} (từ đơn hàng)`);
            } else {
              console.log(`Sách ${item.sach_id} đã có số lượng ${existingItem.so_luong} >= ${item.so_luong} trong đơn hàng, giữ nguyên`);
            }
          } else {
            // Sản phẩm chưa có trong giỏ hàng - thêm mới với số lượng từ đơn hàng
            await createChiTietGioHang({
              gio_hang_id: currentGioHangId!,
              sach_id: item.sach_id,
              so_luong: item.so_luong,
            });
            console.log(`Đã hoàn sách ${item.sach_id} với số lượng ${item.so_luong} về giỏ hàng`);
          }
        }
      });

      await Promise.all(restorePromises);
      await refreshCart();
      window.dispatchEvent(new Event("cartUpdated"));
    } catch (error) {
      console.error("Error restoring cart:", error);
    }
  };

  // Xử lý hủy đơn hàng và khôi phục giỏ hàng
  const handleCancelOrderAndRestoreCart = async (orderId: number) => {
    try {
      // Lấy thông tin đơn hàng mới nhất từ backend
      const orderData = await getDonHangById(orderId);
      
      console.log(`Cancel Order ${orderId} - Current status:`, orderData.trang_thai);
      console.log(`Cancel Order ${orderId} - Order details:`, orderData);

      // Chỉ xóa đơn hàng nếu trạng thái vẫn là "Chờ thanh toán"
      // Nếu đã chuyển sang "Đã xác nhận" hoặc trạng thái khác, không xóa (có thể đã thanh toán thành công)
      if (orderData.trang_thai === "Chờ thanh toán") {
        console.log(`Cancel Order ${orderId} - Status is "Chờ thanh toán", proceeding to delete...`);
        // Khôi phục giỏ hàng trước khi xóa đơn hàng
        await restoreCartFromOrder(orderData);

        // Xóa thông tin đơn hàng pending khỏi sessionStorage
        sessionStorage.removeItem(`pending_order_${orderId}`);

        // Xóa đơn hàng - thêm error handling chi tiết
        try {
          await deleteDonHang(orderId);
          console.log(`Đã xóa đơn hàng ${orderId} thành công từ UserOrders`);
          
          // Đợi một chút để đảm bảo backend đã xóa xong
          await new Promise(resolve => setTimeout(resolve, 300));
          
        } catch (deleteError: any) {
          console.error("Error deleting order from UserOrders:", deleteError);
          // Nếu lỗi từ backend, thông báo chi tiết
          if (deleteError?.response?.data?.message) {
            toast.error(deleteError.response.data.message);
          } else {
            toast.error("Không thể xóa đơn hàng. Vui lòng thử lại hoặc liên hệ admin.");
          }
          // Không navigate, để user có thể thấy đơn hàng và thử lại
          return;
        }

        toast.success(
          "Đã hủy đơn hàng. Sản phẩm đã được khôi phục vào giỏ hàng."
        );

        // Reload orders ngay lập tức để cập nhật danh sách (đơn hàng đã xóa sẽ không còn hiển thị)
        await loadOrders();
        
        // Dispatch event để thông báo cho các component khác
        window.dispatchEvent(new CustomEvent("orderDeleted", {
          detail: { orderId: orderId }
        }));

        // Chuyển đến trang giỏ hàng
        navigate("/gio-hang");
      } else {
        // Đơn hàng đã chuyển sang trạng thái khác (có thể đã thanh toán thành công)
        // Xóa thông tin đơn hàng pending khỏi sessionStorage
        sessionStorage.removeItem(`pending_order_${orderId}`);
        
        if (orderData.trang_thai === "Đã xác nhận") {
          toast.info("Đơn hàng đã được xác nhận. Không thể hủy đơn hàng đã được xác nhận.");
        } else {
          toast.info(`Đơn hàng có trạng thái "${orderData.trang_thai}". Không thể hủy.`);
        }
      }
    } catch (error) {
      console.error("Error canceling order:", error);
      toast.error("Có lỗi xảy ra khi hủy đơn hàng");
    }
  };

  // Hàm xử lý hủy đơn hàng (cập nhật trạng thái thành "Đã hủy")
  const handleCancelOrder = async (orderId: number) => {
    if (!confirm("Bạn có chắc chắn muốn hủy đơn hàng này không?")) {
      return;
    }

    setCancellingOrderId(orderId);
    try {
      await cancelDonHang(orderId);
      toast.success("Hủy đơn hàng thành công");
      // Reload danh sách đơn hàng
      await loadOrders();
      // Đóng dialog chi tiết nếu đang mở
      if (selectedOrder?.don_hang_id === orderId) {
        setIsDetailDialogOpen(false);
        setSelectedOrder(null);
      }
    } catch (error: unknown) {
      console.error("Error cancelling order:", error);
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMessage =
        axiosError.response?.data?.message ||
        axiosError.message ||
        "Không thể hủy đơn hàng";
      toast.error(errorMessage);
    } finally {
      setCancellingOrderId(null);
    }
  };

  // Live search với fulltext trong sản phẩm của đơn hàng
  useEffect(() => {
    let timer: number | undefined;

    const runSearch = async () => {
      const keyword = searchTerm.trim();
      if (keyword.length < 2) {
        setLiveResults([]);
        setShowResults(false);
        return;
      }

      try {
        setIsSearching(true);

        // Sử dụng fulltext search từ API như Header
        const searchResults = await searchSach(keyword);

        // Tạo map sách_id -> danh sách đơn hàng chứa sách đó
        const bookToOrdersMap = new Map<
          number,
          Array<{
            order: DonHang;
            item: ChiTietDonHang & {
              sach?: {
                sach_id: number;
                ten_sach: string;
                anh_bia_url?: string | null;
                anhsach?: Array<{ url: string }>;
              } | null;
            };
          }>
        >();

        orders.forEach((order) => {
          if (order.chitietdonhang && order.chitietdonhang.length > 0) {
            order.chitietdonhang.forEach((item) => {
              if (item.sach?.sach_id) {
                const sachId = item.sach.sach_id;
                if (!bookToOrdersMap.has(sachId)) {
                  bookToOrdersMap.set(sachId, []);
                }
                bookToOrdersMap.get(sachId)!.push({
                  order,
                  item: item as ChiTietDonHang & {
                    sach?: {
                      sach_id: number;
                      ten_sach: string;
                      anh_bia_url?: string | null;
                      anhsach?: Array<{ url: string }>;
                    } | null;
                  },
                });
              }
            });
          }
        });

        // Lọc kết quả: chỉ lấy những sách có trong đơn hàng của user
        const results: SearchResult[] = [];

        for (const book of searchResults) {
          const orderItems = bookToOrdersMap.get(book.sach_id);
          if (orderItems && orderItems.length > 0) {
            // Lấy đơn hàng đầu tiên chứa sách này (hoặc có thể lấy tất cả)
            orderItems.forEach(({ order, item }) => {
              // Tránh trùng lặp
              const exists = results.some(
                (r) =>
                  r.order.don_hang_id === order.don_hang_id &&
                  r.item.chi_tiet_don_hang_id === item.chi_tiet_don_hang_id
              );
              if (!exists) {
                // Cập nhật item với thông tin sách đầy đủ từ search results
                results.push({
                  order,
                  item: {
                    chi_tiet_don_hang_id: item.chi_tiet_don_hang_id,
                    so_luong: item.so_luong,
                    gia_luc_mua: item.gia_luc_mua,
                    sach: book as Sach, // Sử dụng thông tin sách từ fulltext search
                  },
                });
              }
            });
          }
        }

        // Nếu không tìm thấy qua fulltext, tìm kiếm trong mã đơn hàng
        if (results.length === 0) {
          const keywordLower = keyword.toLowerCase();
          orders.forEach((order) => {
            if (order.ma_don_hang?.toLowerCase().includes(keywordLower)) {
              if (order.chitietdonhang && order.chitietdonhang.length > 0) {
                order.chitietdonhang.forEach((item) => {
                  const exists = results.some(
                    (r) =>
                      r.order.don_hang_id === order.don_hang_id &&
                      r.item.chi_tiet_don_hang_id === item.chi_tiet_don_hang_id
                  );
                  if (!exists) {
                    results.push({ order, item } as SearchResult);
                  }
                });
              }
            }
          });
        }

        setLiveResults(results.slice(0, 6)); // Giới hạn 6 kết quả
        setShowResults(true);
      } catch (error) {
        console.error("Live search error:", error);
        setLiveResults([]);
        setShowResults(false);
      } finally {
        setIsSearching(false);
      }
    };

    if (searchTerm.trim()) {
      timer = window.setTimeout(runSearch, 300);
    } else {
      setLiveResults([]);
      setShowResults(false);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [searchTerm, orders]);

  // Handle search form submit
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowResults(false);
    // Filter will be handled by useEffect below
  };

  // Filter orders
  useEffect(() => {
    let filtered = [...orders];

    // Filter by search term (mã đơn hàng, tên người nhận, hoặc tên sản phẩm)
    if (searchTerm.trim()) {
      const keyword = searchTerm.toLowerCase();
      filtered = filtered.filter((order) => {
        // Tìm trong mã đơn hàng và tên người nhận
        const matchOrderInfo =
          order.ma_don_hang.toLowerCase().includes(keyword) ||
          order.ten_nguoi_nhan.toLowerCase().includes(keyword);

        // Tìm trong tên sản phẩm của đơn hàng
        const matchProducts =
          order.chitietdonhang?.some((item) =>
            item.sach?.ten_sach?.toLowerCase().includes(keyword)
          ) || false;

        return matchOrderInfo || matchProducts;
      });
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((order) => order.trang_thai === statusFilter);
    }

    setFilteredOrders(filtered);
  }, [orders, searchTerm, statusFilter]);

  // Load order detail
  const handleViewDetail = async (orderId: number) => {
    try {
      setLoadingDetail(true);
      const orderDetail = await getDonHangById(orderId);
      setSelectedOrder(orderDetail);
      setIsDetailDialogOpen(true);
      // Load đánh giá cho các sản phẩm trong đơn hàng
      await loadProductReviews(orderDetail);
    } catch (error) {
      console.error("Error loading order detail:", error);
      toast.error("Không thể tải chi tiết đơn hàng");
    } finally {
      setLoadingDetail(false);
    }
  };

  // Mở modal đánh giá
  const handleOpenDanhGia = (
    sachId: number,
    donHangId: number,
    sachTen?: string
  ) => {
    const key = `${sachId}_${donHangId}`;
    const existingReview = productReviews.get(key);
    setSelectedSachForReview({ sachId, donHangId, sachTen });
    setExistingDanhGia(existingReview || null);
    setDanhGiaModalOpen(true);
  };

  // Xử lý sau khi đánh giá thành công
  const handleDanhGiaSuccess = async () => {
    if (selectedOrder) {
      await loadProductReviews(selectedOrder);
    }
    // Reload đánh giá cho tất cả đơn hàng
    if (orders.length > 0) {
      await loadAllProductReviews(orders);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Chưa có";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("vi-VN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  // Get image URL helper
  const getImageUrl = (url?: string | null) => {
    if (!url)
      return "https://via.placeholder.com/150x200/6366f1/ffffff?text=No+Image";
    if (url.startsWith("http")) return url;
    const apiBaseUrl = getApiBaseUrl();
    return `${apiBaseUrl}${url}`;
  };

  // Get book image (ưu tiên anhsach)
  const getBookImageUrl = (item: {
    sach?: {
      anhsach?: Array<{ url: string }>;
      anh_bia_url?: string | null;
    } | null;
  }) => {
    if (
      item.sach?.anhsach &&
      item.sach.anhsach.length > 0 &&
      item.sach.anhsach[0]?.url
    ) {
      const url = item.sach.anhsach[0].url;
      if (url.startsWith("http")) return url;
      const apiBaseUrl = getApiBaseUrl();
      return `${apiBaseUrl}${url}`;
    }
    if (item.sach?.anh_bia_url) {
      return getImageUrl(item.sach.anh_bia_url);
    }
    return "https://via.placeholder.com/150x200/6366f1/ffffff?text=No+Image";
  };

  // Get all unique statuses
  const getAllStatuses = () => {
    const statuses = new Set(orders.map((order) => order.trang_thai));
    return Array.from(statuses);
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<
      string,
      {
        label: string;
        variant: "default" | "secondary" | "destructive" | "outline";
        icon: React.ComponentType<{ className?: string }>;
        color: string;
      }
    > = {
      "Chờ xác nhận": {
        label: "Chờ xác nhận",
        variant: "default",
        icon: Clock,
        color: "bg-yellow-100 text-yellow-800 border-yellow-300",
      },
      "Chờ thanh toán": {
        label: "Chờ thanh toán",
        variant: "default",
        icon: Clock,
        color: "bg-orange-100 text-orange-800 border-orange-300",
      },
      "Đang xử lý": {
        label: "Đang xử lý",
        variant: "default",
        icon: Clock,
        color: "bg-blue-100 text-blue-800 border-blue-300",
      },
      "Đã xác nhận": {
        label: "Đã xác nhận",
        variant: "default",
        icon: CheckCircle2,
        color: "bg-green-100 text-green-800 border-green-300",
      },
      "Đang giao hàng": {
        label: "Đang giao hàng",
        variant: "default",
        icon: Truck,
        color: "bg-purple-100 text-purple-800 border-purple-300",
      },
      "Đã giao hàng": {
        label: "Đã giao hàng",
        variant: "default",
        icon: Package,
        color: "bg-indigo-100 text-indigo-800 border-indigo-300",
      },
      "Đã hủy": {
        label: "Đã hủy",
        variant: "destructive",
        icon: XCircle,
        color: "bg-red-100 text-red-800 border-red-300",
      },
      "Thanh toán thất bại": {
        label: "Thanh toán thất bại",
        variant: "destructive",
        icon: XCircle,
        color: "bg-red-100 text-red-800 border-red-300",
      },
      "Hoàn thành": {
        label: "Hoàn thành",
        variant: "default",
        icon: CheckCircle2,
        color: "bg-emerald-100 text-emerald-800 border-emerald-300",
      },
    };

    const statusInfo = statusMap[status] || {
      label: status,
      variant: "secondary" as const,
      icon: Clock,
      color: "bg-gray-100 text-gray-800 border-gray-300",
    };
    const Icon = statusInfo.icon;

    return (
      <Badge
        variant="outline"
        className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold ${statusInfo.color}`}
      >
        <Icon className="h-4 w-4" />
        {statusInfo.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-blue-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Đang tải đơn hàng...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-blue-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Quay lại
          </Button>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
                <ShoppingBag className="h-8 w-8 text-blue-600" />
                Đơn hàng của tôi
              </h1>
              <p className="text-gray-600">
                Xem lịch sử và trạng thái đơn hàng của bạn
              </p>
            </div>
            <Button
              variant="outline"
              onClick={loadOrders}
              className="gap-2"
              disabled={loading}
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Làm mới
            </Button>
          </div>

          {/* Search and Filter */}
          {orders.length > 0 && (
            <div className="mb-6 space-y-4">
              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="relative search-container"
              >
                <div className="relative flex items-center">
                  <div className="absolute left-4 z-10">
                    <Search className="w-5 h-5 text-gray-400" />
                  </div>
                  <Input
                    type="text"
                    placeholder="Tìm kiếm sản phẩm trong đơn hàng..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onFocus={() => {
                      if (liveResults.length > 0) setShowResults(true);
                    }}
                    className="w-full pl-12 pr-32 h-14 text-base rounded-xl border-2 border-gray-200 bg-white shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  />
                  <Button
                    type="submit"
                    className="absolute right-2 h-10 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    Tìm kiếm
                  </Button>

                  {/* Live search results dropdown */}
                  {showResults && (liveResults.length > 0 || isSearching) && (
                    <div className="absolute left-0 right-0 top-full mt-2 bg-white text-gray-900 rounded-lg shadow-xl border border-gray-200 z-50 max-h-80 overflow-y-auto">
                      {isSearching && (
                        <div className="px-4 py-2 text-sm text-gray-500 flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Đang tìm kiếm...
                        </div>
                      )}
                      {!isSearching &&
                        liveResults.map((result, index) => (
                          <button
                            key={`${result.order.don_hang_id}-${
                              result.item.chi_tiet_don_hang_id || index
                            }`}
                            type="button"
                            className="w-full text-left px-4 py-3 hover:bg-gray-100 flex items-center gap-3 border-b border-gray-100 last:border-b-0"
                            onClick={() => {
                              setShowResults(false);
                              setSearchTerm("");
                              handleViewDetail(result.order.don_hang_id);
                            }}
                          >
                            <div className="w-14 h-20 flex-shrink-0 rounded border border-gray-200 shadow-sm overflow-hidden bg-gray-100">
                              <img
                                src={getBookImageUrl(result.item)}
                                alt={result.item.sach?.ten_sach || "Sách"}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    "https://via.placeholder.com/300x400/6366f1/ffffff?text=No+Image";
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold line-clamp-1 text-gray-900">
                                {result.item.sach?.ten_sach || "Sách"}
                              </div>
                              <div className="text-xs text-blue-600 font-medium mt-1">
                                Đơn hàng: {result.order.ma_don_hang}
                              </div>
                              <div className="text-xs text-gray-500 mt-0.5">
                                Số lượng: {result.item.so_luong} •{" "}
                                {formatPrice(result.item.gia_luc_mua)}
                              </div>
                            </div>
                          </button>
                        ))}
                      {!isSearching && liveResults.length === 0 && (
                        <div className="px-4 py-2 text-sm text-gray-500">
                          Không tìm thấy sản phẩm phù hợp
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </form>

              {/* Status Filter */}
              <Card className="border-blue-200 shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <div className="flex items-center gap-2 flex-1">
                      <Filter className="h-4 w-4 text-gray-400" />
                      <label className="text-sm font-medium text-gray-700">
                        Lọc theo trạng thái:
                      </label>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="flex-1 max-w-xs px-4 py-2 border-2 border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      >
                        <option value="all">Tất cả trạng thái</option>
                        {getAllStatuses().map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-sm text-gray-600 font-medium">
                      Hiển thị {filteredOrders.length} / {orders.length} đơn
                      hàng
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {orders.length === 0 ? (
          <Card className="border-blue-200 shadow-md">
            <CardContent className="py-12 text-center">
              <ShoppingBag className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-2">Chưa có đơn hàng nào</h2>
              <p className="text-gray-600 mb-6">
                Bạn chưa có đơn hàng nào. Hãy bắt đầu mua sắm!
              </p>
              <Button
                onClick={() => navigate("/sach")}
                className="bg-gradient-to-r from-blue-500 to-blue-600"
              >
                Mua sắm ngay
              </Button>
            </CardContent>
          </Card>
        ) : filteredOrders.length === 0 ? (
          <Card className="border-blue-200 shadow-md">
            <CardContent className="py-12 text-center">
              <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h2 className="text-xl font-bold mb-2">
                Không tìm thấy đơn hàng
              </h2>
              <p className="text-gray-600 mb-6">
                Không có đơn hàng nào phù hợp với bộ lọc của bạn
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
              >
                Xóa bộ lọc
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => (
              <Card
                key={order.don_hang_id}
                className="border-2 border-blue-200/70 shadow-xl hover:shadow-2xl transition-all duration-300 rounded-xl overflow-hidden !pt-0"
              >
                <CardHeader className="bg-gradient-to-r from-blue-50 via-indigo-50/50 to-purple-50 border-b-2 border-blue-200/50 !pt-5 pb-5 px-6">
                  <div className="flex items-center justify-between flex-wrap gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <CardTitle className="flex items-center gap-3 text-blue-900 mb-3 text-xl font-bold">
                        <div className="p-2.5 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl shadow-sm">
                          <Package className="h-5 w-5 text-blue-700" />
                        </div>
                        Mã đơn:{" "}
                        <span className="font-mono text-lg">
                          {order.ma_don_hang}
                        </span>
                      </CardTitle>
                      <div className="flex items-center gap-4 text-sm text-gray-700">
                        <div className="flex items-center gap-2 bg-white/60 px-3 py-1.5 rounded-lg">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          <span className="font-medium">
                            {formatDate(order.ngay_dat_hang)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {getStatusBadge(order.trang_thai)}
                      {/* Nút hủy đơn hàng - chỉ hiển thị khi đơn hàng có thể hủy */}
                      {/* KHÔNG hiển thị nút hủy cho: Đã xác nhận, Đã giao hàng, Đang giao hàng, Hoàn thành, Đang vận chuyển */}
                      {order.trang_thai !== "Đã hủy" &&
                        order.trang_thai !== "Đã xác nhận" &&
                        order.trang_thai !== "Đã giao hàng" &&
                        order.trang_thai !== "Hoàn thành" &&
                        order.trang_thai !== "Đang giao hàng" &&
                        order.trang_thai !== "Đang vận chuyển" &&
                        ["Chờ xác nhận", "Chờ thanh toán"].includes(
                          order.trang_thai
                        ) && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleCancelOrder(order.don_hang_id)}
                            disabled={cancellingOrderId === order.don_hang_id}
                            className="gap-2"
                          >
                            {cancellingOrderId === order.don_hang_id ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Đang hủy...
                              </>
                            ) : (
                              <>
                                <XCircle className="h-4 w-4" />
                                Hủy đơn hàng
                              </>
                            )}
                          </Button>
                        )}
                      {/* Nút Thanh toán khi đơn hàng ở trạng thái "Chờ thanh toán" */}
                      {/* Chỉ hiển thị nút nếu đơn hàng thực sự ở trạng thái "Chờ thanh toán" 
                          và có phương thức thanh toán VNPay hoặc SePay */}
                      {order.trang_thai === "Chờ thanh toán" && 
                       order.phuongthucthanhtoan && 
                       (order.phuongthucthanhtoan.ten_phuong_thuc?.toLowerCase().includes("vnpay") ||
                        order.phuongthucthanhtoan.ten_phuong_thuc?.toLowerCase().includes("sepay")) && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={async () => {
                            // Reload lại đơn hàng để đảm bảo trạng thái mới nhất
                            try {
                              const latestOrder = await getDonHangById(order.don_hang_id);
                              
                              // Kiểm tra lại trạng thái trước khi chuyển đến trang thanh toán
                              if (latestOrder.trang_thai !== "Chờ thanh toán") {
                                toast.info(`Đơn hàng đã chuyển sang trạng thái "${latestOrder.trang_thai}". Đang tải lại danh sách...`);
                                await loadOrders();
                                return;
                              }
                              
                              // Kiểm tra phương thức thanh toán
                              const paymentMethod = latestOrder.phuongthucthanhtoan?.ten_phuong_thuc?.toLowerCase() || "";
                              if (paymentMethod.includes("vnpay")) {
                                navigate(`/thanh-toan-vnpay?orderId=${latestOrder.don_hang_id}`);
                              } else if (paymentMethod.includes("sepay")) {
                                navigate(`/thanh-toan-sepay?orderId=${latestOrder.don_hang_id}`);
                              } else {
                                toast.error("Không xác định được phương thức thanh toán");
                              }
                            } catch (error) {
                              console.error("Error checking order status:", error);
                              toast.error("Không thể kiểm tra trạng thái đơn hàng. Vui lòng thử lại.");
                            }
                          }}
                          className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CreditCard className="h-4 w-4" />
                          Thanh toán
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetail(order.don_hang_id)}
                        className="gap-2 border-2 hover:bg-blue-50 hover:border-blue-300 transition-all rounded-lg"
                      >
                        <Eye className="h-4 w-4" />
                        Chi tiết
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-6 pb-6">
                  <div className="space-y-4">
                    {/* Order Items */}
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900 flex items-center gap-2 text-lg">
                        <FileText className="h-5 w-5 text-blue-600" />
                        Sản phẩm ({order.chitietdonhang?.length || 0})
                      </h3>
                      <div className="space-y-3">
                        {order.chitietdonhang
                          ?.slice(0, 3)
                          .map((item, index) => {
                            const canReview =
                              order.trang_thai === "Đã giao hàng" ||
                              order.trang_thai === "Hoàn thành";
                            const reviewKey = item.sach_id
                              ? `${item.sach_id}_${order.don_hang_id}`
                              : null;
                            const existingReview = reviewKey
                              ? productReviews.get(reviewKey)
                              : null;
                            const hasReviewed = !!existingReview;

                            return (
                              <div
                                key={index}
                                className="flex items-center gap-4 p-4 bg-gradient-to-r from-gray-50 to-blue-50/30 rounded-xl hover:from-blue-50 hover:to-indigo-50/30 transition-all border border-gray-100 hover:border-blue-200 hover:shadow-md"
                              >
                                {/* Book Image */}
                                <div className="w-20 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-200 border-2 border-gray-200 shadow-sm">
                                  <img
                                    src={getBookImageUrl(item)}
                                    alt={item.sach?.ten_sach || "Sách"}
                                    className="w-full h-full object-contain"
                                    onError={(e) => {
                                      (e.target as HTMLImageElement).src =
                                        "https://via.placeholder.com/150x200/6366f1/ffffff?text=No+Image";
                                    }}
                                  />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm text-gray-900 line-clamp-2 leading-tight">
                                    {item.sach?.ten_sach || "Sách"}
                                  </p>
                                  <p className="text-xs text-gray-600 mt-2">
                                    Số lượng: {item.so_luong} x{" "}
                                    {formatPrice(item.gia_luc_mua)}
                                  </p>
                                  {canReview && (
                                    <div className="flex items-center gap-2 mt-2">
                                      {hasReviewed ? (
                                        <div className="flex items-center gap-2">
                                          <Badge
                                            variant="outline"
                                            className="bg-green-50 text-green-700 border-green-300 text-xs"
                                          >
                                            <CheckCircle2 className="w-3 h-3 mr-1" />
                                            Đã đánh giá
                                          </Badge>
                                          <div className="flex items-center gap-0.5">
                                            {[1, 2, 3, 4, 5].map((sao) => (
                                              <Star
                                                key={sao}
                                                className={`w-3 h-3 ${
                                                  sao <=
                                                  (existingReview?.xep_hang ||
                                                    0)
                                                    ? "fill-yellow-400 text-yellow-400"
                                                    : "fill-gray-200 text-gray-200"
                                                }`}
                                              />
                                            ))}
                                          </div>
                                        </div>
                                      ) : (
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() =>
                                            handleOpenDanhGia(
                                              item.sach_id!,
                                              order.don_hang_id,
                                              item.sach?.ten_sach
                                            )
                                          }
                                          className="gap-1.5 border-blue-300 text-blue-600 hover:bg-blue-50 text-xs h-7 px-2"
                                        >
                                          <MessageSquare className="w-3 h-3" />
                                          Đánh giá
                                        </Button>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <p className="font-bold text-blue-600 whitespace-nowrap text-base">
                                  {formatPrice(
                                    item.gia_luc_mua * item.so_luong
                                  )}
                                </p>
                              </div>
                            );
                          })}
                        {order.chitietdonhang &&
                          order.chitietdonhang.length > 3 && (
                            <p className="text-sm text-gray-600 text-center py-2">
                              + {order.chitietdonhang.length - 3} sản phẩm khác
                            </p>
                          )}
                      </div>
                    </div>

                    {/* Order Summary */}
                    <div className="border-t-2 border-gray-200 pt-5 space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700 font-medium">
                          Tạm tính:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatPrice(order.tam_tinh)}
                        </span>
                      </div>
                      {order.phi_van_chuyen && order.phi_van_chuyen > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-700 font-medium">
                            Phí vận chuyển:
                          </span>
                          <span className="font-semibold text-gray-900">
                            {formatPrice(order.phi_van_chuyen)}
                          </span>
                        </div>
                      )}
                      {order.giam_gia_voucher && order.giam_gia_voucher > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span className="font-medium">Giảm giá voucher:</span>
                          <span className="font-semibold">
                            -{formatPrice(order.giam_gia_voucher)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-xl pt-3 border-t-2 border-blue-200 bg-gradient-to-r from-blue-50/50 to-purple-50/50 -mx-6 px-6 py-3 rounded-b-xl">
                        <span className="text-gray-900">Tổng cộng:</span>
                        <span className="text-blue-600">
                          {formatPrice(order.tong_tien)}
                        </span>
                      </div>
                    </div>

                    {/* Quick Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t-2 border-gray-200 pt-5">
                      <div className="flex items-center gap-3 text-sm bg-blue-50/50 px-4 py-3 rounded-lg border border-blue-100">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Truck className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Vận chuyển</p>
                          <p className="font-semibold text-gray-900">
                            {order.phuongthucvanchuyen?.ten_phuong_thuc ||
                              "N/A"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-sm bg-purple-50/50 px-4 py-3 rounded-lg border border-purple-100">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <CreditCard className="h-4 w-4 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Thanh toán</p>
                          <p className="font-semibold text-gray-900">
                            {order.phuongthucthanhtoan?.ten_phuong_thuc ||
                              "N/A"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Order Detail Dialog */}
        <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-2xl">
                <Receipt className="h-6 w-6 text-blue-600" />
                Chi tiết đơn hàng
              </DialogTitle>
              <DialogDescription>
                Mã đơn: {selectedOrder?.ma_don_hang}
              </DialogDescription>
            </DialogHeader>

            {loadingDetail ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : selectedOrder ? (
              <div className="space-y-6">
                {/* Order Status */}
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="text-sm text-gray-600">Trạng thái đơn hàng</p>
                    <div className="mt-2">
                      {getStatusBadge(selectedOrder.trang_thai)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Ngày đặt</p>
                      <p className="font-semibold text-gray-900">
                        {formatDate(selectedOrder.ngay_dat_hang)}
                      </p>
                    </div>
                    {/* Nút hủy đơn hàng trong dialog chi tiết */}
                    {selectedOrder.trang_thai !== "Đã hủy" &&
                      selectedOrder.trang_thai !== "Đã giao hàng" &&
                      selectedOrder.trang_thai !== "Hoàn thành" &&
                      selectedOrder.trang_thai !== "Đang giao hàng" &&
                      selectedOrder.trang_thai !== "Đang vận chuyển" &&
                      [
                        "Chờ xác nhận",
                        "Chờ thanh toán",
                        "Đã xác nhận",
                      ].includes(selectedOrder.trang_thai) && (
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            handleCancelOrder(selectedOrder.don_hang_id)
                          }
                          disabled={
                            cancellingOrderId === selectedOrder.don_hang_id
                          }
                          className="gap-2"
                        >
                          {cancellingOrderId === selectedOrder.don_hang_id ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Đang hủy...
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4" />
                              Hủy đơn hàng
                            </>
                          )}
                        </Button>
                      )}
                  </div>
                </div>

                {/* Customer Info */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <UserIcon className="h-5 w-5 text-blue-600" />
                      Thông tin người nhận
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-center gap-2">
                        <UserIcon className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Họ tên</p>
                          <p className="font-medium">
                            {selectedOrder.ten_nguoi_nhan}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-500">Số điện thoại</p>
                          <p className="font-medium">
                            {selectedOrder.sdt_nguoi_nhan}
                          </p>
                        </div>
                      </div>
                      {selectedOrder.email_nguoi_nhan && (
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-500">Email</p>
                            <p className="font-medium">
                              {selectedOrder.email_nguoi_nhan}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                        <div>
                          <p className="text-xs text-gray-500">
                            Địa chỉ giao hàng
                          </p>
                          <p className="font-medium">
                            {selectedOrder.dia_chi_giao_hang}
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Order Items */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Package className="h-5 w-5 text-blue-600" />
                      Sản phẩm trong đơn hàng (
                      {selectedOrder.chitietdonhang?.length || 0})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedOrder.chitietdonhang?.map((item, index) => {
                        const canReview =
                          selectedOrder.trang_thai === "Đã giao hàng" ||
                          selectedOrder.trang_thai === "Hoàn thành";
                        const reviewKey = item.sach_id
                          ? `${item.sach_id}_${selectedOrder.don_hang_id}`
                          : null;
                        const existingReview = reviewKey
                          ? productReviews.get(reviewKey)
                          : null;
                        const hasReviewed = !!existingReview;

                        return (
                          <div
                            key={index}
                            className="flex items-center gap-4 p-4 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="w-20 h-28 flex-shrink-0 rounded overflow-hidden bg-gray-200">
                              <img
                                src={getBookImageUrl(item)}
                                alt={item.sach?.ten_sach || "Sách"}
                                className="w-full h-full object-contain"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src =
                                    "https://via.placeholder.com/150x200/6366f1/ffffff?text=No+Image";
                                }}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-semibold text-gray-900 mb-1 line-clamp-2">
                                {item.sach?.ten_sach || "Sách"}
                              </h4>
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                <span>Số lượng: {item.so_luong}</span>
                                <span>•</span>
                                <span>
                                  Giá: {formatPrice(item.gia_luc_mua)}
                                </span>
                              </div>
                              {canReview && (
                                <div className="flex items-center gap-2 mt-2">
                                  {hasReviewed ? (
                                    <div className="flex items-center gap-2">
                                      <Badge
                                        variant="outline"
                                        className="bg-green-50 text-green-700 border-green-300"
                                      >
                                        <CheckCircle2 className="w-3 h-3 mr-1" />
                                        Đã đánh giá
                                      </Badge>
                                      <div className="flex items-center gap-1">
                                        {[1, 2, 3, 4, 5].map((sao) => (
                                          <Star
                                            key={sao}
                                            className={`w-4 h-4 ${
                                              sao <=
                                              (existingReview?.xep_hang || 0)
                                                ? "fill-yellow-400 text-yellow-400"
                                                : "fill-gray-200 text-gray-200"
                                            }`}
                                          />
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        handleOpenDanhGia(
                                          item.sach_id!,
                                          selectedOrder.don_hang_id,
                                          item.sach?.ten_sach
                                        )
                                      }
                                      className="gap-2 border-blue-300 text-blue-600 hover:bg-blue-50"
                                    >
                                      <MessageSquare className="w-4 h-4" />
                                      Đánh giá sản phẩm
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-blue-600 text-lg">
                                {formatPrice(item.gia_luc_mua * item.so_luong)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>

                {/* Payment & Shipping Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <CreditCard className="h-5 w-5 text-blue-600" />
                        Phương thức thanh toán
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-medium">
                        {selectedOrder.phuongthucthanhtoan?.ten_phuong_thuc ||
                          "N/A"}
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Truck className="h-5 w-5 text-blue-600" />
                        Phương thức vận chuyển
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="font-medium">
                        {selectedOrder.phuongthucvanchuyen?.ten_phuong_thuc ||
                          "N/A"}
                      </p>
                      {selectedOrder.phi_van_chuyen &&
                        selectedOrder.phi_van_chuyen > 0 && (
                          <p className="text-sm text-gray-600 mt-1">
                            Phí: {formatPrice(selectedOrder.phi_van_chuyen)}
                          </p>
                        )}
                    </CardContent>
                  </Card>
                </div>

                {/* Order Summary */}
                <Card className="bg-blue-50">
                  <CardHeader>
                    <CardTitle className="text-lg">Tóm tắt đơn hàng</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Tạm tính:</span>
                      <span className="font-semibold">
                        {formatPrice(selectedOrder.tam_tinh)}
                      </span>
                    </div>
                    {selectedOrder.phi_van_chuyen &&
                      selectedOrder.phi_van_chuyen > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Phí vận chuyển:</span>
                          <span className="font-semibold">
                            {formatPrice(selectedOrder.phi_van_chuyen)}
                          </span>
                        </div>
                      )}
                    {selectedOrder.giam_gia_voucher &&
                      selectedOrder.giam_gia_voucher > 0 && (
                        <div className="flex justify-between text-sm text-green-600">
                          <span>Giảm giá voucher:</span>
                          <span className="font-semibold">
                            -{formatPrice(selectedOrder.giam_gia_voucher)}
                          </span>
                        </div>
                      )}
                    {selectedOrder.voucher && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Mã voucher:</span>
                        <Badge variant="outline">
                          {selectedOrder.voucher.ma_voucher}
                        </Badge>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-xl pt-3 border-t border-blue-200">
                      <span>Tổng cộng:</span>
                      <span className="text-blue-600">
                        {formatPrice(selectedOrder.tong_tien)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </DialogContent>
        </Dialog>

        {/* Đánh giá Modal */}
        {selectedSachForReview && (
          <ModalDanhGia
            open={danhGiaModalOpen}
            onOpenChange={setDanhGiaModalOpen}
            sachId={selectedSachForReview.sachId}
            donHangId={selectedSachForReview.donHangId}
            sachTen={selectedSachForReview.sachTen}
            existingDanhGia={existingDanhGia}
            onSuccess={handleDanhGiaSuccess}
          />
        )}
      </div>
    </div>
  );
};

export default UserOrders;
