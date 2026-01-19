import { useState, useEffect, useCallback } from 'react';
import { useUserAuth } from './useUserAuth';
import {
  getYeuThichByKhachHangId,
  checkYeuThich,
  addYeuThich,
  removeYeuThich,
  type YeuThich
} from '../services/yeuThichService';
import { toast } from 'sonner';

export const useWishlist = () => {
  const { user } = useUserAuth();
  const [wishlist, setWishlist] = useState<YeuThich[]>([]);
  const [loading, setLoading] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());

  // Load danh sách yêu thích
  const loadWishlist = useCallback(async () => {
    if (!user?.id) {
      setWishlist([]);
      setWishlistIds(new Set());
      return;
    }

    try {
      setLoading(true);
      const data = await getYeuThichByKhachHangId(user.id);
      setWishlist(data);
      setWishlistIds(new Set(data.map(item => item.sach_id)));
    } catch (error) {
      console.error('Error loading wishlist:', error);
      toast.error('Không thể tải danh sách yêu thích');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Kiểm tra sách có trong yêu thích không
  const isInWishlist = useCallback(async (sachId: number): Promise<boolean> => {
    if (!user?.id) return false;
    
    if (wishlistIds.has(sachId)) return true;
    
    try {
      const result = await checkYeuThich(user.id, sachId);
      if (result) {
        setWishlistIds(prev => new Set(prev).add(sachId));
      }
      return result;
    } catch (error) {
      return false;
    }
  }, [user?.id, wishlistIds]);

  // Thêm vào yêu thích
  const addToWishlist = useCallback(async (sachId: number) => {
    if (!user?.id) {
      toast.error('Vui lòng đăng nhập để thêm vào yêu thích');
      return false;
    }

    try {
      await addYeuThich({
        khach_hang_id: user.id,
        sach_id: sachId
      });
      
      setWishlistIds(prev => new Set(prev).add(sachId));
      await loadWishlist(); // Reload để có đầy đủ thông tin sách
      toast.success('Đã thêm vào yêu thích');
      return true;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Không thể thêm vào yêu thích';
      if (message.includes('đã có')) {
        toast.info('Sách đã có trong danh sách yêu thích');
      } else {
        toast.error(message);
      }
      return false;
    }
  }, [user?.id, loadWishlist]);

  // Xóa khỏi yêu thích
  const removeFromWishlist = useCallback(async (sachId: number) => {
    if (!user?.id) {
      return false;
    }

    try {
      await removeYeuThich({
        khach_hang_id: user.id,
        sach_id: sachId
      });
      
      setWishlistIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(sachId);
        return newSet;
      });
      setWishlist(prev => prev.filter(item => item.sach_id !== sachId));
      toast.success('Đã xóa khỏi yêu thích');
      return true;
    } catch (error) {
      toast.error('Không thể xóa khỏi yêu thích');
      return false;
    }
  }, [user?.id]);

  // Toggle yêu thích
  const toggleWishlist = useCallback(async (sachId: number) => {
    if (wishlistIds.has(sachId)) {
      return await removeFromWishlist(sachId);
    } else {
      return await addToWishlist(sachId);
    }
  }, [wishlistIds, addToWishlist, removeFromWishlist]);

  // Load wishlist khi user đăng nhập
  useEffect(() => {
    if (user?.id) {
      loadWishlist();
    } else {
      setWishlist([]);
      setWishlistIds(new Set());
    }
  }, [user?.id, loadWishlist]);

  return {
    wishlist,
    wishlistIds,
    loading,
    isInWishlist,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    loadWishlist
  };
};

