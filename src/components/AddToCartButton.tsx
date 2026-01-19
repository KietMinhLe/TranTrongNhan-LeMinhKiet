import { useState } from "react";
import { Button } from "./ui/button";
import { ShoppingCart, Loader2 } from "lucide-react";
import ModalThemVaoGioHang from "./ModalThemVaoGioHang";
import { useAddToCart } from "../hooks/useCart";
import type { Sach } from "../services/sachService";

interface NutThemVaoGioHangProps {
  book: Sach;
  quantity?: number;
  variant?:
    | "default"
    | "outline"
    | "ghost"
    | "link"
    | "destructive"
    | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  showIcon?: boolean;
  children?: React.ReactNode;
  useModal?: boolean;
  skipModal?: boolean;
}

const NutThemVaoGioHang = ({
  book,
  quantity = 1,
  variant = "default",
  size = "default",
  className = "",
  showIcon = true,
  children,
  useModal = true,
  skipModal = false, // Bỏ qua modal và thêm trực tiếp
}: NutThemVaoGioHangProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addToCart } = useAddToCart();

  const handleClick = async () => {
    if (loading) return;

    // Nếu skipModal là true, thêm trực tiếp mà không mở modal
    if (skipModal) {
      setLoading(true);
      try {
        await addToCart(book, quantity);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Nếu useModal là true, mở modal thay vì thêm trực tiếp
    if (useModal) {
      setIsModalOpen(true);
      return;
    }

    // Thêm trực tiếp (cho các trường hợp thêm nhanh)
    setLoading(true);
    try {
      await addToCart(book, quantity);
    } finally {
      setLoading(false);
    }
  };

  const isOutOfStock = (book.so_luong || 0) === 0;

  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleClick}
        disabled={isOutOfStock || loading}
        title={isOutOfStock ? "Sản phẩm đã hết hàng" : "Thêm vào giỏ hàng"}
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Đang thêm...
          </>
        ) : (
          <>
            {showIcon && <ShoppingCart className="h-4 w-4 mr-2" />}
            {children || (isOutOfStock ? "Hết hàng" : "Thêm vào giỏ")}
          </>
        )}
      </Button>

      {useModal && !skipModal && (
        <ModalThemVaoGioHang
          book={book}
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          initialQuantity={quantity}
        />
      )}
    </>
  );
};

export default NutThemVaoGioHang;
