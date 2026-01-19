import { useCart as useCartContext } from './useCartContext';
import { getOrCreateGioHang } from '../services/gioHangService';
import { createChiTietGioHang } from '../services/chiTietGioHangService';
import { toast } from 'sonner';
import type { Sach } from '../services/sachService';

export const useAddToCart = () => {
  const { refreshCart, gioHangId } = useCartContext();

  const addToCart = async (book: Sach, quantity: number = 1) => {
    try {
      console.log('🛒 Bắt đầu thêm sách vào giỏ hàng:', { 
        bookId: book.sach_id, 
        bookName: book.ten_sach, 
        quantity,
        soLuongTonKho: book.so_luong 
      });

      // Kiểm tra số lượng tồn kho
      const soLuongTonKho = book.so_luong ?? 0;
      if (soLuongTonKho < quantity) {
        console.error('❌ Số lượng không đủ:', { soLuongTonKho, quantity });
        toast.error(`Số lượng sách không đủ. Chỉ còn ${soLuongTonKho} cuốn`);
        return false;
      }

      if (soLuongTonKho === 0) {
        console.error('❌ Sản phẩm hết hàng');
        toast.error('Sản phẩm đã hết hàng');
        return false;
      }

      // Luôn kiểm tra và tạo giỏ hàng nếu chưa có
      let currentGioHangId = gioHangId;
      
      // Kiểm tra từ localStorage trước
      const savedGioHangId = localStorage.getItem('gio_hang_id');
      if (savedGioHangId) {
        const parsedId = parseInt(savedGioHangId, 10);
        if (!isNaN(parsedId) && parsedId > 0) {
          currentGioHangId = parsedId;
          console.log('📋 Lấy giỏ hàng từ localStorage:', { gioHangId: currentGioHangId });
        }
      }

      // Nếu chưa có giỏ hàng, tạo mới
      if (!currentGioHangId) {
        console.log('🆕 Chưa có giỏ hàng, tạo mới...');
        // Lấy hoặc tạo session ID
        let sessionId = sessionStorage.getItem('session_id');
        if (!sessionId) {
          sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          sessionStorage.setItem('session_id', sessionId);
          console.log('📝 Tạo session ID mới:', sessionId);
        } else {
          console.log('📝 Sử dụng session ID hiện có:', sessionId);
        }

        // Lấy khách hàng ID từ localStorage nếu có
        const khachHangInfo = localStorage.getItem('khach_hang_info');
        let khachHangId: number | undefined;
        if (khachHangInfo) {
          try {
            const parsed = JSON.parse(khachHangInfo);
            // Hỗ trợ cả 'id' và 'khach_hang_id'
            khachHangId = parsed.khach_hang_id || parsed.id;
            if (khachHangId) {
              khachHangId = Number(khachHangId);
              console.log('👤 Khách hàng ID:', khachHangId);
            }
          } catch (error) {
            console.warn('⚠️ Không thể parse khach_hang_info:', error);
          }
        }

        // Tạo giỏ hàng mới
        console.log('🔄 Đang tạo giỏ hàng...', { khachHangId, sessionId });
        try {
          const gioHang = await getOrCreateGioHang(khachHangId, sessionId);
          if (!gioHang || !gioHang.gio_hang_id) {
            throw new Error('Không thể tạo giỏ hàng - giỏ hàng không có ID');
          }
          localStorage.setItem('gio_hang_id', gioHang.gio_hang_id.toString());
          currentGioHangId = gioHang.gio_hang_id;
          console.log('✅ Đã tạo giỏ hàng:', { gioHangId: currentGioHangId });
        } catch (error) {
          console.error('❌ Lỗi khi tạo giỏ hàng:', error);
          const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
          const errorMessage = axiosError.response?.data?.message || axiosError.message || 'Không thể tạo giỏ hàng. Vui lòng thử lại.';
          toast.error(errorMessage);
          return false;
        }
      }

      // Đảm bảo có gioHangId hợp lệ trước khi tiếp tục
      if (!currentGioHangId) {
        console.error('❌ Không có gio_hang_id sau khi tạo giỏ hàng');
        toast.error('Lỗi: Không thể lấy ID giỏ hàng');
        return false;
      }

      // Thêm sách vào giỏ hàng
      // Đảm bảo tất cả giá trị là số nguyên
      const gioHangIdNum = Number(currentGioHangId);
      const sachIdNum = Number(book.sach_id);
      const quantityNum = Number(quantity);

      if (isNaN(gioHangIdNum) || gioHangIdNum <= 0) {
        console.error('❌ gio_hang_id không hợp lệ:', currentGioHangId);
        toast.error('Lỗi: ID giỏ hàng không hợp lệ');
        return false;
      }

      if (isNaN(sachIdNum) || sachIdNum <= 0) {
        console.error('❌ sach_id không hợp lệ:', book.sach_id);
        toast.error('Lỗi: ID sách không hợp lệ');
        return false;
      }

      if (isNaN(quantityNum) || quantityNum <= 0) {
        console.error('❌ quantity không hợp lệ:', quantity);
        toast.error('Lỗi: Số lượng không hợp lệ');
        return false;
      }

      console.log('📦 Đang thêm sách vào giỏ hàng...', {
        gio_hang_id: gioHangIdNum,
        sach_id: sachIdNum,
        so_luong: quantityNum
      });

      const newCartItem = await createChiTietGioHang({
        gio_hang_id: gioHangIdNum,
        sach_id: sachIdNum,
        so_luong: quantityNum
      });
      console.log('✅ Đã thêm sách vào giỏ hàng:', newCartItem);

      // Lưu chi_tiet_gio_hang_id của sách vừa thêm vào localStorage để tự động chọn
      if (newCartItem.chi_tiet_gio_hang_id) {
        // Lấy danh sách selectedCartItems hiện tại từ localStorage
        try {
          const existingSelected = JSON.parse(
            localStorage.getItem("selectedCartItems") || "[]"
          ) as number[];
          
          // Thêm chi_tiet_gio_hang_id mới vào danh sách nếu chưa có
          if (!existingSelected.includes(newCartItem.chi_tiet_gio_hang_id)) {
            existingSelected.push(newCartItem.chi_tiet_gio_hang_id);
            localStorage.setItem(
              "selectedCartItems",
              JSON.stringify(existingSelected)
            );
            // Đánh dấu là auto-selected để có thể xóa sau khi chuyển trang
            localStorage.setItem("isAutoSelected", "true");
          }
        } catch (error) {
          console.error("Error updating selectedCartItems:", error);
          // Nếu có lỗi, chỉ lưu item mới
          localStorage.setItem(
            "selectedCartItems",
            JSON.stringify([newCartItem.chi_tiet_gio_hang_id])
          );
          localStorage.setItem("isAutoSelected", "true");
        }
      }

      // Đảm bảo gio_hang_id đã được lưu vào localStorage TRƯỚC khi refresh
      if (currentGioHangId) {
        localStorage.setItem('gio_hang_id', currentGioHangId.toString());
        console.log('💾 Đã lưu gio_hang_id vào localStorage:', currentGioHangId);
      }

      // Delay một chút để đảm bảo database đã commit và localStorage đã được set
      await new Promise(resolve => setTimeout(resolve, 200));

      // Phát sự kiện cartUpdated TRƯỚC để trigger refresh trong các component
      window.dispatchEvent(new Event('cartUpdated'));

      // Làm mới giỏ hàng - đảm bảo context được cập nhật
      try {
        console.log('🔄 Đang refresh giỏ hàng với ID:', currentGioHangId);
        // Gọi refreshCart để cập nhật context - nó sẽ tự động lấy từ localStorage
        if (refreshCart) {
          // Force refresh bằng cách clear state trước
          await refreshCart();
          console.log('✅ Đã refresh giỏ hàng thành công');
        } else {
          console.warn('⚠️ refreshCart không có sẵn, gọi trực tiếp API...');
          // Fallback: gọi API trực tiếp nếu refreshCart không có
          const { getChiTietGioHangByGioHangId } = await import('../services/chiTietGioHangService');
          const updatedItems = await getChiTietGioHangByGioHangId(currentGioHangId);
          console.log('✅ Đã load lại giỏ hàng trực tiếp:', updatedItems?.length || 0, 'sản phẩm');
        }
      } catch (refreshError) {
        console.error('⚠️ Lỗi khi refresh giỏ hàng:', refreshError);
        // Vẫn tiếp tục vì đã thêm thành công vào DB
        // Phát event lại để các component khác có thể tự refresh
        window.dispatchEvent(new Event('cartUpdated'));
      }

      toast.success(`Đã thêm "${book.ten_sach}" vào giỏ hàng!`);
      return true;
    } catch (error: unknown) {
      console.error('Error adding to cart:', error);
      const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage = axiosError.response?.data?.message || axiosError.message || 'Không thể thêm sách vào giỏ hàng';
      toast.error(errorMessage);
      return false;
    }
  };

  return { addToCart };
};

