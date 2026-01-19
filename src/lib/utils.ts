import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Hàm tạo slug từ tên sách
export function createSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // Loại bỏ dấu
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "") // Loại bỏ ký tự đặc biệt
    .replace(/\s+/g, "-") // Thay khoảng trắng bằng dấu gạch ngang
    .replace(/-+/g, "-") // Loại bỏ nhiều dấu gạch ngang liên tiếp
    .trim()
    .replace(/^-+|-+$/g, ""); // Loại bỏ dấu gạch ngang ở đầu và cuối
}

// Hàm lấy slug từ sách (sử dụng slug nếu có, nếu không thì tạo từ ten_sach)
export function getBookSlug(book: { slug?: string; ten_sach: string; sach_id: number }): string {
  // Ưu tiên sử dụng slug từ database
  if (book.slug && book.slug.trim()) {
    return book.slug.trim();
  }
  
  // Nếu không có slug, tạo từ ten_sach
  const baseSlug = createSlug(book.ten_sach || '');
  
  // Nếu slug rỗng hoặc không hợp lệ, chỉ dùng ID
  if (!baseSlug || baseSlug.trim() === '') {
    return String(book.sach_id);
  }
  
  // Kết hợp slug và ID để đảm bảo unique
  return `${baseSlug}-${book.sach_id}`;
}
