import { useEffect, useState, useCallback, useMemo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  getAllSach,
  searchSach,
  getTacGiaNames,
  getTacGiaIds,
  type Sach,
} from "../../services/sachService";
import { getAllDanhMuc, type DanhMuc } from "../../services/danhMucService";
import { getAllNgonNgu, type NgonNgu } from "../../services/ngonNguService";
import { useAddToCart } from "../../hooks/useCart";
import { useWishlist } from "../../hooks/useWishlist";
import { useUserAuth } from "../../hooks/useUserAuth";
import { getApiBaseUrl } from "../../utils/apiConfig";
import { getBookSlug } from "../../lib/utils";
import {
  Card,
  CardContent,
  CardTitle,
  CardDescription,
} from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Input } from "../../components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "../../components/ui/pagination";
import {
  Eye,
  ShoppingCart,
  Search,
  X,
  SlidersHorizontal,
  Tag,
  User,
  DollarSign,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  Heart,
  CheckSquare,
  Square,
  Mic,
  MicOff,
} from "lucide-react";
import { toast } from "sonner";
import { useSpeechRecognition } from "../../hooks/useSpeechRecognition";

const UserSach = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addToCart } = useAddToCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useUserAuth();
  const [books, setBooks] = useState<Sach[]>([]);
  const [filteredBooks, setFilteredBooks] = useState<Sach[]>([]);
  const [allCategories, setAllCategories] = useState<DanhMuc[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [sortBy, setSortBy] = useState("ten_sach-asc");
  const [selectedCategories, setSelectedCategories] = useState<number[]>(() => {
    const categoryParam = searchParams.get("categories");
    if (categoryParam) {
      return categoryParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));
    }
    return [];
  });
  const [selectedAuthors, setSelectedAuthors] = useState<number[]>(() => {
    const authorParam = searchParams.get("tac-gia");
    if (authorParam) {
      return authorParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));
    }
    return [];
  });
  const [authorSearchQuery, setAuthorSearchQuery] = useState("");
  const [expandedAuthors, setExpandedAuthors] = useState(true);
  const [selectedLanguages, setSelectedLanguages] = useState<number[]>(() => {
    const languageParam = searchParams.get("languages");
    if (languageParam) {
      return languageParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));
    }
    return [];
  });
  const [languageSearchQuery, setLanguageSearchQuery] = useState("");
  const [expandedLanguages, setExpandedLanguages] = useState(true);
  const [allLanguages, setAllLanguages] = useState<NgonNgu[]>([]);
  const [priceRange, setPriceRange] = useState({ min: 0, max: 10000000 });
  const [currentPage, setCurrentPage] = useState(1);
  const [booksPerPage] = useState(12);
  const [showFilters, setShowFilters] = useState(false);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState(true);

  // Hook nhận diện giọng nói
  const {
    isListening,
    transcript,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  } = useSpeechRecognition((transcript) => {
    // Khi có kết quả nhận diện, cập nhật từ khóa tìm kiếm và tự động tìm kiếm
    setSearchQuery(transcript);
    setSearchParams({ q: transcript });
  });

  // Debounce cho việc tải sách khi chọn danh mục (phải khai báo trước loadBooks)
  const [debouncedCategories, setDebouncedCategories] =
    useState<number[]>(selectedCategories);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCategories(selectedCategories);
    }, 300); // Debounce 300ms để tránh gọi API quá nhiều

    return () => clearTimeout(timer);
  }, [selectedCategories]);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      let data: Sach[];

      if (searchQuery.trim()) {
        data = await searchSach(searchQuery.trim());
      } else {
        // Gửi danh sách danh mục, tác giả và ngôn ngữ đã chọn lên backend để lọc
        data = await getAllSach(
          debouncedCategories.length > 0 ? debouncedCategories : undefined,
          selectedAuthors.length > 0 ? selectedAuthors : undefined,
          selectedLanguages.length > 0 ? selectedLanguages : undefined
        );
      }

      setBooks(data);

      // Tải danh mục cho dropdown
      try {
        const categoriesData = await getAllDanhMuc();
        setAllCategories(categoriesData);
      } catch (err) {
        console.error("Error loading categories:", err);
      }

      // Tải danh sách ngôn ngữ
      try {
        const languagesData = await getAllNgonNgu();
        setAllLanguages(languagesData);
      } catch (err) {
        console.error("Error loading languages:", err);
      }
    } catch (err: unknown) {
      console.error("Error loading books:", err);
      toast.error("Không thể tải danh sách sách");
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, debouncedCategories, selectedAuthors, selectedLanguages]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  // Đồng bộ selectedCategories khi URL thay đổi (ví dụ khi click vào menu)
  useEffect(() => {
    const categoryParam = searchParams.get("categories");
    if (categoryParam) {
      const categoryIds = categoryParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));

      // Chỉ cập nhật nếu khác với giá trị hiện tại
      const currentIds = [...selectedCategories].sort();
      const newIds = [...categoryIds].sort();
      if (JSON.stringify(currentIds) !== JSON.stringify(newIds)) {
        setSelectedCategories(categoryIds);
      }
    } else {
      // Nếu không có categories trong URL, xóa selection
      if (selectedCategories.length > 0) {
        setSelectedCategories([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Cuộn lên đầu trang khi kết quả tìm kiếm thay đổi
  useEffect(() => {
    if (searchQuery && filteredBooks.length > 0) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [searchQuery, filteredBooks.length]);

  // Hiển thị lỗi voice recognition
  useEffect(() => {
    if (speechError) {
      toast.error(speechError);
    }
  }, [speechError]);

  // Hàm toggle voice search
  const handleVoiceSearch = () => {
    if (isListening) {
      stopListening();
      toast.info("Đã dừng nhận diện giọng nói");
    } else {
      resetTranscript();
      startListening();
      toast.info("Đang nghe... Hãy nói từ khóa tìm kiếm của bạn.");
    }
  };

  // Đồng bộ searchQuery với URL query param khi URL thay đổi (ví dụ: từ Header search)
  useEffect(() => {
    const qParam = searchParams.get("q");
    if (qParam !== null && qParam !== searchQuery) {
      // Có query param trong URL, cập nhật searchQuery
      setSearchQuery(qParam);
    } else if (qParam === null && searchQuery) {
      // Không có query param trong URL nhưng state có, xóa searchQuery để hiển thị tất cả sách
      setSearchQuery("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Đồng bộ selectedAuthors với URL query param
  useEffect(() => {
    const authorParam = searchParams.get("tac-gia");
    if (authorParam) {
      const authorIds = authorParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));
      setSelectedAuthors(authorIds);
    } else {
      setSelectedAuthors([]);
    }
  }, [searchParams]);

  // Đồng bộ selectedLanguages với URL query param
  useEffect(() => {
    const languageParam = searchParams.get("languages");
    if (languageParam) {
      const languageIds = languageParam
        .split(",")
        .map((id) => parseInt(id, 10))
        .filter((id) => !isNaN(id));
      setSelectedLanguages(languageIds);
    } else {
      setSelectedLanguages([]);
    }
  }, [searchParams]);

  // Toggle tác giả
  const handleAuthorToggle = (authorId: number) => {
    setSelectedAuthors((prev) => {
      const newAuthors = prev.includes(authorId)
        ? prev.filter((id) => id !== authorId)
        : [...prev, authorId];

      // Cập nhật URL params
      const newParams = new URLSearchParams(searchParams);
      if (newAuthors.length > 0) {
        newParams.set("tac-gia", newAuthors.join(","));
      } else {
        newParams.delete("tac-gia");
      }
      setSearchParams(newParams);

      return newAuthors;
    });
  };

  // Lọc ngôn ngữ dựa trên danh mục đã chọn
  // Chỉ hiển thị ngôn ngữ có sách trong các danh mục đã chọn
  const availableLanguages = useMemo(() => {
    if (!books || books.length === 0) return [];

    // Sử dụng Map để đảm bảo không trùng lặp theo ngon_ngu_id
    const languagesMap = new Map<
      number,
      { ngon_ngu_id: number; ten_ngon_ngu: string }
    >();

    if (selectedCategories.length === 0) {
      // Nếu không chọn danh mục nào, hiển thị tất cả ngôn ngữ từ tất cả sách
      books.forEach((book) => {
        const ngonngu = book.sach_ngonngu?.[0]?.ngonngu;
        if (ngonngu && ngonngu.ngon_ngu_id && ngonngu.ten_ngon_ngu) {
          if (!languagesMap.has(ngonngu.ngon_ngu_id)) {
            languagesMap.set(ngonngu.ngon_ngu_id, {
              ngon_ngu_id: ngonngu.ngon_ngu_id,
              ten_ngon_ngu: ngonngu.ten_ngon_ngu,
            });
          }
        }
      });
    } else {
      // Khi có chọn danh mục, chỉ hiển thị ngôn ngữ có sách trong các danh mục đã chọn
      books
        .filter((book) =>
          book.sach_danhmuc?.some((sd: { danhmuc: { danh_muc_id: number } }) =>
            selectedCategories.includes(sd.danhmuc.danh_muc_id)
          )
        )
        .forEach((book) => {
          const ngonngu = book.sach_ngonngu?.[0]?.ngonngu;
          if (ngonngu && ngonngu.ngon_ngu_id && ngonngu.ten_ngon_ngu) {
            if (!languagesMap.has(ngonngu.ngon_ngu_id)) {
              languagesMap.set(ngonngu.ngon_ngu_id, {
                ngon_ngu_id: ngonngu.ngon_ngu_id,
                ten_ngon_ngu: ngonngu.ten_ngon_ngu,
              });
            }
          }
        });
    }

    // Sắp xếp theo tên để dễ tìm
    return Array.from(languagesMap.values()).sort((a, b) =>
      a.ten_ngon_ngu.localeCompare(b.ten_ngon_ngu)
    );
  }, [books, selectedCategories]);

  // Ghi nhớ ngôn ngữ đã lọc để tránh render lại không cần thiết và loại bỏ trùng lặp
  const memoizedFilteredLanguages = useMemo(() => {
    if (!availableLanguages || availableLanguages.length === 0) return [];

    // Lọc theo search query và loại bỏ trùng lặp
    const filtered = availableLanguages.filter(
      (language) =>
        language &&
        language.ten_ngon_ngu &&
        language.ten_ngon_ngu
          .toLowerCase()
          .includes(languageSearchQuery.toLowerCase())
    );

    // Loại bỏ trùng lặp theo ngon_ngu_id (đảm bảo chắc chắn)
    const uniqueLanguagesMap = new Map<
      number,
      { ngon_ngu_id: number; ten_ngon_ngu: string }
    >();
    filtered.forEach((language) => {
      if (language && language.ngon_ngu_id) {
        uniqueLanguagesMap.set(language.ngon_ngu_id, language);
      }
    });

    // Sắp xếp theo tên để dễ tìm
    return Array.from(uniqueLanguagesMap.values()).sort((a, b) =>
      a.ten_ngon_ngu.localeCompare(b.ten_ngon_ngu)
    );
  }, [availableLanguages, languageSearchQuery]);

  // Toggle ngôn ngữ
  const handleLanguageToggle = (languageId: number) => {
    setSelectedLanguages((prev) => {
      const newLanguages = prev.includes(languageId)
        ? prev.filter((id) => id !== languageId)
        : [...prev, languageId];

      // Cập nhật URL params
      const newParams = new URLSearchParams(searchParams);
      if (newLanguages.length > 0) {
        newParams.set("languages", newLanguages.join(","));
      } else {
        newParams.delete("languages");
      }
      setSearchParams(newParams);

      return newLanguages;
    });
  };

  // Select/Deselect tất cả ngôn ngữ đã lọc
  const handleSelectAllLanguages = useCallback(() => {
    if (memoizedFilteredLanguages.length === 0) return;

    const allFilteredIds = memoizedFilteredLanguages.map(
      (language) => language.ngon_ngu_id
    );
    const allSelected = allFilteredIds.every((id) =>
      selectedLanguages.includes(id)
    );

    setSelectedLanguages((prev) => {
      let newLanguages: number[];
      if (allSelected) {
        // Bỏ chọn tất cả
        newLanguages = prev.filter((id) => !allFilteredIds.includes(id));
      } else {
        // Chọn tất cả
        newLanguages = [...prev];
        allFilteredIds.forEach((id) => {
          if (!newLanguages.includes(id)) {
            newLanguages.push(id);
          }
        });
      }

      // Cập nhật URL
      const newParams = new URLSearchParams(searchParams);
      if (newLanguages.length > 0) {
        newParams.set("languages", newLanguages.join(","));
      } else {
        newParams.delete("languages");
      }
      setSearchParams(newParams);

      return newLanguages;
    });
  }, [
    memoizedFilteredLanguages,
    selectedLanguages,
    searchParams,
    setSearchParams,
  ]);

  const applyFilters = useCallback(() => {
    let filtered = [...books];

    // Lọc theo nhiều danh mục - sách phải thuộc ít nhất một trong các danh mục đã chọn
    if (selectedCategories.length > 0) {
      filtered = filtered.filter((book) =>
        book.sach_danhmuc?.some((sd: { danhmuc: { danh_muc_id: number } }) =>
          selectedCategories.includes(sd.danhmuc.danh_muc_id)
        )
      );
    }

    // Lọc theo nhiều tác giả - sách phải thuộc ít nhất một trong các tác giả đã chọn
    if (selectedAuthors.length > 0) {
      filtered = filtered.filter((book) => {
        const bookAuthorIds = getTacGiaIds(book);
        return bookAuthorIds.some((id) => selectedAuthors.includes(id));
      });
    }

    // Lọc theo nhiều ngôn ngữ - sách phải thuộc ít nhất một trong các ngôn ngữ đã chọn
    if (selectedLanguages.length > 0) {
      filtered = filtered.filter((book) =>
        book.sach_ngonngu?.some((sn) => {
          const ngonngu = sn.ngonngu;
          return ngonngu && selectedLanguages.includes(ngonngu.ngon_ngu_id);
        })
      );
    }

    // Lọc theo khoảng giá
    filtered = filtered.filter(
      (book) => book.gia_ban >= priceRange.min && book.gia_ban <= priceRange.max
    );

    // Sắp xếp sách
    filtered.sort((a, b) => {
      if (sortBy === "price-asc") {
        return a.gia_ban - b.gia_ban;
      } else if (sortBy === "price-desc") {
        return b.gia_ban - a.gia_ban;
      } else if (sortBy === "ten_sach-asc") {
        return a.ten_sach.localeCompare(b.ten_sach);
      } else if (sortBy === "ten_sach-desc") {
        return b.ten_sach.localeCompare(a.ten_sach);
      } else if (sortBy === "newest") {
        const dateA = a.ngay_tao ? new Date(a.ngay_tao).getTime() : 0;
        const dateB = b.ngay_tao ? new Date(b.ngay_tao).getTime() : 0;
        return dateB - dateA;
      }
      return 0;
    });

    setFilteredBooks(filtered);
    setCurrentPage(1);
  }, [
    books,
    sortBy,
    selectedCategories,
    selectedAuthors,
    selectedLanguages,
    priceRange,
  ]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Nếu có từ khóa, đặt query param và tải sách
    // Nếu không có từ khóa, xóa query param và tải tất cả sách
    if (searchQuery.trim()) {
      setSearchParams({ q: searchQuery.trim() });
    } else {
      setSearchParams({});
      // Đảm bảo searchQuery được xóa
      setSearchQuery("");
    }
    // loadBooks sẽ được gọi tự động khi searchQuery thay đổi
  };

  const handleClearFilters = () => {
    setSearchQuery("");
    setSelectedCategories([]);
    setSelectedAuthors([]);
    setSelectedLanguages([]);
    setPriceRange({ min: 0, max: 10000000 });
    setSortBy("ten_sach-asc");
    setSearchParams({});
    loadBooks();
  };

  const handleCategoryToggle = (categoryId: number) => {
    setSelectedCategories((prev) => {
      const newCategories = prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId];

      // Cập nhật URL params
      const newParams = new URLSearchParams(searchParams);
      if (newCategories.length > 0) {
        newParams.set("categories", newCategories.join(","));
      } else {
        newParams.delete("categories");
      }
      setSearchParams(newParams);

      return newCategories;
    });
  };

  // Memoize filtered categories để tránh re-render không cần thiết (phải định nghĩa trước handleSelectAllCategories)
  const memoizedFilteredCategories = useMemo(() => {
    return allCategories.filter((cat: DanhMuc) =>
      cat.ten_danh_muc.toLowerCase().includes(categorySearchQuery.toLowerCase())
    );
  }, [allCategories, categorySearchQuery]);

  // Lọc tác giả dựa trên danh mục đã chọn
  // Chỉ hiển thị tác giả có sách trong các danh mục đã chọn
  // Backend đã lọc sách theo danh mục, nên tất cả sách trong books đã thuộc danh mục đó
  const availableAuthors = useMemo(() => {
    if (!books || books.length === 0) return [];

    // Sử dụng Map để đảm bảo không trùng lặp theo tac_gia_id
    const authorsMap = new Map<
      number,
      { tac_gia_id: number; ten_tac_gia: string }
    >();

    if (selectedCategories.length === 0) {
      // Nếu không chọn danh mục nào, hiển thị tất cả tác giả từ tất cả sách
      books.forEach((book) => {
        if (book.sach_tacgia && book.sach_tacgia.length > 0) {
          book.sach_tacgia.forEach((st) => {
            const tacGia = st.tacgia;
            if (tacGia && tacGia.tac_gia_id && tacGia.ten_tac_gia) {
              // Chỉ thêm nếu chưa có trong map (tránh trùng lặp)
              if (!authorsMap.has(tacGia.tac_gia_id)) {
                authorsMap.set(tacGia.tac_gia_id, {
                  tac_gia_id: tacGia.tac_gia_id,
                  ten_tac_gia: tacGia.ten_tac_gia,
                });
              }
            }
          });
        }
      });
    } else {
      // Khi có chọn danh mục, backend đã lọc sách rồi
      // Nhưng vẫn cần đảm bảo sách thuộc danh mục đã chọn (kiểm tra kép)
      books
        .filter((book) =>
          book.sach_danhmuc?.some((sd: { danhmuc: { danh_muc_id: number } }) =>
            selectedCategories.includes(sd.danhmuc.danh_muc_id)
          )
        )
        .forEach((book) => {
          if (book.sach_tacgia && book.sach_tacgia.length > 0) {
            book.sach_tacgia.forEach((st) => {
              const tacGia = st.tacgia;
              if (tacGia && tacGia.tac_gia_id && tacGia.ten_tac_gia) {
                // Chỉ thêm nếu chưa có trong map (tránh trùng lặp)
                if (!authorsMap.has(tacGia.tac_gia_id)) {
                  authorsMap.set(tacGia.tac_gia_id, {
                    tac_gia_id: tacGia.tac_gia_id,
                    ten_tac_gia: tacGia.ten_tac_gia,
                  });
                }
              }
            });
          }
        });
    }

    // Sắp xếp theo tên để dễ tìm
    return Array.from(authorsMap.values()).sort((a, b) =>
      a.ten_tac_gia.localeCompare(b.ten_tac_gia)
    );
  }, [books, selectedCategories]);

  // Memoize filtered authors để tránh re-render không cần thiết và loại bỏ trùng lặp
  const memoizedFilteredAuthors = useMemo(() => {
    if (!availableAuthors || availableAuthors.length === 0) return [];

    // Lọc theo search query và loại bỏ trùng lặp theo tên (đảm bảo mỗi tác giả chỉ xuất hiện 1 lần)
    const filtered = availableAuthors.filter(
      (author) =>
        author &&
        author.ten_tac_gia &&
        author.ten_tac_gia
          .toLowerCase()
          .includes(authorSearchQuery.toLowerCase())
    );

    // Loại bỏ trùng lặp theo tac_gia_id (đảm bảo chắc chắn)
    const uniqueAuthorsMap = new Map<
      number,
      { tac_gia_id: number; ten_tac_gia: string }
    >();
    filtered.forEach((author) => {
      if (author && author.tac_gia_id) {
        uniqueAuthorsMap.set(author.tac_gia_id, author);
      }
    });

    // Sắp xếp theo tên để dễ tìm
    return Array.from(uniqueAuthorsMap.values()).sort((a, b) =>
      a.ten_tac_gia.localeCompare(b.ten_tac_gia)
    );
  }, [availableAuthors, authorSearchQuery]);

  // Select/Deselect tất cả tác giả đã lọc (phải định nghĩa sau memoizedFilteredAuthors)
  const handleSelectAllAuthors = useCallback(() => {
    if (memoizedFilteredAuthors.length === 0) return;

    const allFilteredIds = memoizedFilteredAuthors.map(
      (author) => author.tac_gia_id
    );
    const allSelected = allFilteredIds.every((id) =>
      selectedAuthors.includes(id)
    );

    setSelectedAuthors((prev) => {
      let newAuthors: number[];
      if (allSelected) {
        // Bỏ chọn tất cả
        newAuthors = prev.filter((id) => !allFilteredIds.includes(id));
      } else {
        // Chọn tất cả
        newAuthors = [...prev];
        allFilteredIds.forEach((id) => {
          if (!newAuthors.includes(id)) {
            newAuthors.push(id);
          }
        });
      }

      // Cập nhật URL
      const newParams = new URLSearchParams(searchParams);
      if (newAuthors.length > 0) {
        newParams.set("tac-gia", newAuthors.join(","));
      } else {
        newParams.delete("tac-gia");
      }
      setSearchParams(newParams);

      return newAuthors;
    });
  }, [memoizedFilteredAuthors, selectedAuthors, searchParams, setSearchParams]);

  // Select/Deselect tất cả danh mục đã lọc
  const handleSelectAllCategories = useCallback(() => {
    if (memoizedFilteredCategories.length === 0) return;

    const allFilteredIds = memoizedFilteredCategories.map(
      (cat: DanhMuc) => cat.danh_muc_id
    );
    const allSelected = allFilteredIds.every((id) =>
      selectedCategories.includes(id)
    );

    setSelectedCategories((prev) => {
      let newCategories: number[];
      if (allSelected) {
        // Bỏ chọn tất cả
        newCategories = prev.filter((id) => !allFilteredIds.includes(id));
      } else {
        // Chọn tất cả
        newCategories = [...prev];
        allFilteredIds.forEach((id) => {
          if (!newCategories.includes(id)) {
            newCategories.push(id);
          }
        });
      }

      // Cập nhật URL
      const newParams = new URLSearchParams(searchParams);
      if (newCategories.length > 0) {
        newParams.set("categories", newCategories.join(","));
      } else {
        newParams.delete("categories");
      }
      setSearchParams(newParams);

      return newCategories;
    });
  }, [
    memoizedFilteredCategories,
    selectedCategories,
    searchParams,
    setSearchParams,
  ]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(price);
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
    return "https://via.placeholder.com/300x400/6366f1/ffffff?text=No+Image";
  };

  const handleViewDetails = (book: Sach) => {
    navigate(`/sach/${getBookSlug(book)}`);
  };

  const handleAddToCart = (book: Sach) => {
    addToCart(book, 1);
  };

  // Phân trang
  const indexOfLastBook = currentPage * booksPerPage;
  const indexOfFirstBook = indexOfLastBook - booksPerPage;
  const currentBooks = filteredBooks.slice(indexOfFirstBook, indexOfLastBook);
  const totalPages = Math.ceil(filteredBooks.length / booksPerPage);

  const BookCard = ({ book }: { book: Sach }) => {
    const bookCategories =
      book.sach_danhmuc?.map(
        (sd: { danhmuc: { ten_danh_muc: string } }) => sd.danhmuc.ten_danh_muc
      ) || [];
    const isLowStock = (book.so_luong || 0) < 5;
    const discount =
      book.gia_bia > book.gia_ban
        ? Math.round(((book.gia_bia - book.gia_ban) / book.gia_bia) * 100)
        : 0;
    const [isFavorite, setIsFavorite] = useState(false);

    // Kiểm tra trạng thái yêu thích khi component mount hoặc book thay đổi
    useEffect(() => {
      if (user?.id) {
        isInWishlist(book.sach_id).then(setIsFavorite);
      } else {
        setIsFavorite(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [book.sach_id, user]);

    return (
      <div className="transform transition-all duration-300 hover:scale-[1.03] hover:-translate-y-1 active:scale-[0.98] h-full">
        <Card className="h-full flex flex-col border-0 bg-gradient-to-br from-white to-gray-50/50 shadow-md hover:shadow-xl hover:shadow-blue-200/50 transition-all duration-300 rounded-xl overflow-hidden group backdrop-blur-sm">
          {/* Image Container with Gradient Overlay */}
          <div
            className="relative overflow-hidden aspect-[3/4] bg-gradient-to-br from-gray-100 via-gray-50 to-white flex-shrink-0"
            // Thêm onClick ở đây
            onClick={() => handleViewDetails(book)}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/5 to-transparent z-0"></div>
            <img
              src={getBookImageUrl(book)}
              alt={book.ten_sach}
              className="w-full h-full object-contain transition-all duration-500 group-hover:scale-110 group-hover:brightness-105 p-2 relative z-10"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://via.placeholder.com/300x400/6366f1/ffffff?text=No+Image";
              }}
            />
            {/* Discount Badge with Modern Design */}
            {discount > 0 && (
              <div className="absolute top-2 left-2 z-20">
                <Badge className="bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-lg text-[10px] px-2 py-0.5 font-bold rounded-full border-2 border-white/50 backdrop-blur-sm">
                  -{discount}%
                </Badge>
              </div>
            )}
            {/* Stock Badge */}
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
            {/* Wishlist Button - Hiện khi hover */}
            <div className="absolute top-2 right-2 z-30 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <Button
                variant="secondary"
                size="icon"
                className={`h-8 w-8 rounded-full bg-white/90 hover:bg-white shadow-lg backdrop-blur-sm ${
                  isFavorite ? "bg-red-50" : ""
                }`}
                onClick={async (e) => {
                  e.stopPropagation();
                  if (!user) {
                    toast.error("Vui lòng đăng nhập để thêm vào yêu thích");
                    return;
                  }
                  const success = await toggleWishlist(book.sach_id);
                  if (success !== undefined) {
                    setIsFavorite(!isFavorite);
                  }
                }}
              >
                <Heart
                  className={`w-4 h-4 ${
                    isFavorite ? "fill-red-500 text-red-500" : "text-red-500"
                  }`}
                />
              </Button>
            </div>
            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-blue-500/0 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"></div>
          </div>

          {/* Content with Modern Styling */}
          <CardContent className="flex flex-col gap-2 px-3 pt-3 pb-3 flex-shrink-0 flex-grow bg-white/80 backdrop-blur-sm">
            <div className="flex flex-col gap-1.5 flex-grow">
              <CardTitle
                className="text-xs line-clamp-2 font-bold text-gray-900 group-hover:text-blue-600 transition-colors leading-tight min-h-[2.5rem] bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text group-hover:from-blue-600 group-hover:to-blue-500"
                // Thêm onClick ở đây
                onClick={() => handleViewDetails(book)}
              >
                {book.ten_sach}
              </CardTitle>
              <CardDescription
                className="text-[10px] text-gray-600 flex items-center gap-1.5 line-clamp-1 font-medium"
                // Thêm onClick ở đây
                onClick={(e) => {
                  e.stopPropagation();
                  const authorIds = getTacGiaIds(book);
                  if (authorIds.length > 0) {
                    // Gửi ID tác giả đầu tiên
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
              {book.sach_nhaxuatban?.[0]?.nhaxuatban && (
                <CardDescription className="text-[10px] text-gray-500 flex items-center gap-1.5 line-clamp-1 font-medium">
                  <span className="text-purple-500 text-xs flex-shrink-0">
                    📚
                  </span>
                  <span className="truncate">
                    {book.sach_nhaxuatban[0].nhaxuatban.ten_nha_xuat_ban}
                  </span>
                </CardDescription>
              )}
            </div>

            {/* Category Badge */}
            <div className="flex flex-wrap gap-1 min-h-[1.25rem]">
              {bookCategories.slice(0, 1).map((cat: string, idx: number) => (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="text-[9px] bg-gradient-to-r from-blue-500 to-indigo-500 text-white border-0 px-2 py-0.5 rounded-full shadow-sm"
                >
                  {cat}
                </Badge>
              ))}
            </div>

            {/* Price Section with Modern Design */}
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

              {/* Modern Buttons */}
              <div className="flex gap-1.5 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-2 border-blue-200 text-blue-600 hover:bg-gradient-to-r hover:from-blue-50 hover:to-blue-100 hover:border-blue-400 hover:text-blue-700 text-[10px] h-7 px-2 rounded-lg transition-all duration-200 font-semibold shadow-sm hover:shadow-md"
                  onClick={() => handleViewDetails(book)}
                >
                  <Eye className="w-3 h-3 mr-1" />
                  Xem
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1 bg-gradient-to-r from-blue-500 via-blue-600 to-indigo-600 hover:from-blue-600 hover:via-blue-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg text-[10px] h-7 px-2 rounded-lg transition-all duration-200 font-semibold border-0"
                  onClick={() => handleAddToCart(book)}
                  disabled={(book.so_luong || 0) === 0}
                >
                  <ShoppingCart className="w-3 h-3 mr-1" />
                  Thêm
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  const activeFiltersCount = [
    selectedCategories.length > 0,
    selectedAuthors.length > 0,
    selectedLanguages.length > 0,
    searchQuery,
    priceRange.min > 0,
    priceRange.max < 10000000,
  ].filter(Boolean).length;

  return (
    <div className="min-h-screen py-8 bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #c4b5fd;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a78bfa;
        }
      `}</style>
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Danh sách sách
          </h1>
          <p className="text-gray-600 text-lg">
            Khám phá bộ sưu tập sách đa dạng của chúng tôi
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <form onSubmit={handleSearch} className="relative">
            <div className="relative flex items-center">
              <div className="absolute left-4 z-10">
                <Search className="w-5 h-5 text-gray-400" />
              </div>
              <Input
                type="text"
                placeholder="Tìm kiếm theo tên sách, tác giả..."
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  setSearchQuery(e.target.value);
                  // Reset transcript khi người dùng gõ
                  if (transcript) {
                    resetTranscript();
                  }
                }}
                className={`w-full pl-12 ${
                  browserSupportsSpeechRecognition ? "pr-40" : "pr-32"
                } h-14 text-base rounded-xl border-2 border-gray-200 bg-white shadow-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all`}
              />

              {/* Voice Search Button */}
              {browserSupportsSpeechRecognition && (
                <Button
                  type="button"
                  onClick={handleVoiceSearch}
                  className={`absolute right-32 h-10 w-10 p-0 rounded-lg transition-all ${
                    isListening
                      ? "bg-red-500 hover:bg-red-600 text-white animate-pulse shadow-lg"
                      : "bg-gray-100 hover:bg-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                  title={
                    isListening
                      ? "Dừng nhận diện giọng nói"
                      : "Tìm kiếm bằng giọng nói"
                  }
                >
                  {isListening ? (
                    <MicOff className="w-5 h-5" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </Button>
              )}

              <Button
                type="submit"
                className="absolute right-2 h-10 px-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Tìm kiếm
              </Button>
            </div>

            {/* Hiển thị trạng thái đang nghe */}
            {isListening && (
              <div className="mt-2 flex items-center gap-2 text-red-600 text-sm font-medium animate-pulse">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-ping"></div>
                <span>Đang nghe... Hãy nói từ khóa tìm kiếm</span>
              </div>
            )}

            {/* Hiển thị transcript sau khi nhận diện xong */}
            {transcript && !isListening && (
              <div className="mt-2 text-sm text-blue-600 bg-blue-50 px-3 py-2 rounded-lg border border-blue-200">
                <span className="font-medium">Đã nhận diện: </span>
                <span className="italic">"{transcript}"</span>
              </div>
            )}
          </form>
        </div>

        {/* Filter Toggle and Active Filters */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all"
          >
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Bộ lọc
            {activeFiltersCount > 0 && (
              <Badge className="ml-2 bg-blue-500 text-white">
                {activeFiltersCount}
              </Badge>
            )}
            {showFilters ? (
              <ChevronUp className="w-4 h-4 ml-2" />
            ) : (
              <ChevronDown className="w-4 h-4 ml-2" />
            )}
          </Button>

          {/* Active Filter Badges */}
          {activeFiltersCount > 0 && (
            <div className="flex flex-wrap gap-2">
              {searchQuery && (
                <Badge
                  variant="secondary"
                  className="bg-blue-100 text-blue-700 border-blue-200 px-3 py-1"
                >
                  <Search className="w-3 h-3 mr-1" />"{searchQuery}"
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSearchParams({});
                      loadBooks();
                    }}
                    className="ml-2 hover:text-blue-900"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {selectedCategories.length > 0 &&
                selectedCategories.map((categoryId) => {
                  const category = allCategories.find(
                    (cat) => cat.danh_muc_id === categoryId
                  );
                  return category ? (
                    <Badge
                      key={categoryId}
                      variant="secondary"
                      className="bg-purple-100 text-purple-700 border-purple-200 px-3 py-1"
                    >
                      <Tag className="w-3 h-3 mr-1" />
                      {category.ten_danh_muc}
                      <button
                        onClick={() => handleCategoryToggle(categoryId)}
                        className="ml-2 hover:text-purple-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ) : null;
                })}
              {selectedAuthors.length > 0 &&
                selectedAuthors.map((authorId) => {
                  const author = availableAuthors.find(
                    (a) => a.tac_gia_id === authorId
                  );
                  return author ? (
                    <Badge
                      key={authorId}
                      variant="secondary"
                      className="bg-green-100 text-green-700 border-green-200 px-3 py-1"
                    >
                      <User className="w-3 h-3 mr-1" />
                      {author.ten_tac_gia}
                      <button
                        onClick={() => handleAuthorToggle(authorId)}
                        className="ml-2 hover:text-green-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ) : null;
                })}
              {selectedLanguages.length > 0 &&
                selectedLanguages.map((languageId) => {
                  const language = allLanguages.find(
                    (l) => l.ngon_ngu_id === languageId
                  );
                  return language ? (
                    <Badge
                      key={languageId}
                      variant="secondary"
                      className="bg-indigo-100 text-indigo-700 border-indigo-200 px-3 py-1"
                    >
                      <BookOpen className="w-3 h-3 mr-1" />
                      {language.ten_ngon_ngu}
                      <button
                        onClick={() => handleLanguageToggle(languageId)}
                        className="ml-2 hover:text-indigo-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ) : null;
                })}
              {(priceRange.min > 0 || priceRange.max < 10000000) && (
                <Badge
                  variant="secondary"
                  className="bg-orange-100 text-orange-700 border-orange-200 px-3 py-1"
                >
                  <DollarSign className="w-3 h-3 mr-1" />
                  {formatPrice(priceRange.min)} - {formatPrice(priceRange.max)}
                  <button
                    onClick={() => setPriceRange({ min: 0, max: 10000000 })}
                    className="ml-2 hover:text-orange-900"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              )}
              {activeFiltersCount > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <X className="w-4 h-4 mr-1" />
                  Xóa tất cả
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mb-6 bg-gradient-to-br from-white via-gray-50/30 to-white rounded-2xl shadow-xl border-2 border-gray-200/50 p-6 animate-in slide-in-from-top-2 duration-300 backdrop-blur-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {/* Category Filter - Multi-select với checkbox - Tối ưu */}
              <div className="space-y-3 bg-white rounded-xl border-2 border-purple-200/50 shadow-md hover:shadow-lg transition-all p-4">
                <div className="flex items-center justify-between pb-2 border-b border-purple-100">
                  <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <div className="p-1.5 bg-purple-100 rounded-lg">
                      <Tag className="w-4 h-4 text-purple-600" />
                    </div>
                    Danh mục
                    {selectedCategories.length > 0 && (
                      <span className="ml-1 px-2 py-0.5 bg-purple-500 text-white rounded-full text-xs font-bold shadow-sm">
                        {selectedCategories.length}
                      </span>
                    )}
                  </label>
                  <button
                    onClick={() => setExpandedCategories(!expandedCategories)}
                    className="p-1 hover:bg-purple-50 rounded-lg transition-colors"
                  >
                    {expandedCategories ? (
                      <ChevronUp className="w-4 h-4 text-purple-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-purple-600" />
                    )}
                  </button>
                </div>

                {expandedCategories && (
                  <>
                    {/* Search box trong danh mục */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Tìm danh mục..."
                        value={categorySearchQuery}
                        onChange={(e) => setCategorySearchQuery(e.target.value)}
                        className="pl-9 h-9 text-sm border-gray-200 focus:border-purple-500 focus:ring-purple-200"
                      />
                    </div>

                    {/* Select All / Deselect All */}
                    {memoizedFilteredCategories.length > 0 && (
                      <button
                        onClick={handleSelectAllCategories}
                        className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-purple-600 hover:bg-purple-50 rounded-lg transition-colors border border-purple-200"
                      >
                        <span className="flex items-center gap-2">
                          {memoizedFilteredCategories.every((cat: DanhMuc) =>
                            selectedCategories.includes(cat.danh_muc_id)
                          ) ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                          {memoizedFilteredCategories.every((cat: DanhMuc) =>
                            selectedCategories.includes(cat.danh_muc_id)
                          )
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </span>
                        <span className="text-gray-500">
                          ({memoizedFilteredCategories.length})
                        </span>
                      </button>
                    )}

                    {/* Danh sách danh mục với scroll */}
                    <div className="max-h-64 overflow-y-auto border-2 border-purple-100 rounded-lg bg-gray-50/50 p-2 space-y-1 custom-scrollbar shadow-inner">
                      {memoizedFilteredCategories.length > 0 ? (
                        memoizedFilteredCategories.map((cat: DanhMuc) => {
                          const isSelected = selectedCategories.includes(
                            cat.danh_muc_id
                          );
                          return (
                            <label
                              key={cat.danh_muc_id}
                              className={`flex items-center justify-between cursor-pointer p-2 rounded transition-all ${
                                isSelected
                                  ? "bg-purple-50 border border-purple-200"
                                  : "hover:bg-gray-50"
                              }`}
                            >
                              <div className="flex items-center space-x-2 flex-1 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() =>
                                    handleCategoryToggle(cat.danh_muc_id)
                                  }
                                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500 focus:ring-2 flex-shrink-0"
                                />
                                <span className="text-sm text-gray-700 truncate flex-1">
                                  {cat.ten_danh_muc}
                                </span>
                              </div>
                            </label>
                          );
                        })
                      ) : categorySearchQuery ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không tìm thấy danh mục "{categorySearchQuery}"
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Đang tải danh mục...
                        </p>
                      )}
                    </div>

                    {/* Xóa tất cả danh mục đã chọn */}
                    {selectedCategories.length > 0 && (
                      <button
                        onClick={() => {
                          setSelectedCategories([]);
                          const newParams = new URLSearchParams(searchParams);
                          newParams.delete("categories");
                          setSearchParams(newParams);
                        }}
                        className="w-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50 py-1.5 px-2 rounded transition-colors font-medium"
                      >
                        <X className="w-3 h-3 inline mr-1" />
                        Xóa tất cả ({selectedCategories.length})
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Author Filter - Multi-select với checkbox, dựa vào danh mục đã chọn */}
              <div className="space-y-3 bg-white rounded-xl border-2 border-green-200/50 shadow-md hover:shadow-lg transition-all p-4">
                <div className="flex items-center justify-between pb-2 border-b border-green-100">
                  <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <div className="p-1.5 bg-green-100 rounded-lg">
                      <User className="w-4 h-4 text-green-600" />
                    </div>
                    Tác giả
                    {selectedAuthors.length > 0 && (
                      <span className="ml-1 px-2 py-0.5 bg-green-500 text-white rounded-full text-xs font-bold shadow-sm">
                        {selectedAuthors.length}
                      </span>
                    )}
                  </label>
                  <button
                    onClick={() => setExpandedAuthors(!expandedAuthors)}
                    className="p-1 hover:bg-green-50 rounded-lg transition-colors"
                  >
                    {expandedAuthors ? (
                      <ChevronUp className="w-4 h-4 text-green-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-green-600" />
                    )}
                  </button>
                </div>

                {expandedAuthors && (
                  <>
                    {/* Search box trong tác giả */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Tìm tác giả..."
                        value={authorSearchQuery}
                        onChange={(e) => setAuthorSearchQuery(e.target.value)}
                        className="pl-9 h-9 text-sm border-gray-200 focus:border-green-500 focus:ring-green-200"
                      />
                    </div>

                    {/* Select All / Deselect All */}
                    {memoizedFilteredAuthors.length > 0 && (
                      <button
                        onClick={handleSelectAllAuthors}
                        className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-green-600 hover:bg-green-50 rounded-lg transition-colors border border-green-200"
                      >
                        <span className="flex items-center gap-2">
                          {memoizedFilteredAuthors.every((author) =>
                            selectedAuthors.includes(author.tac_gia_id)
                          ) ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                          {memoizedFilteredAuthors.every((author) =>
                            selectedAuthors.includes(author.tac_gia_id)
                          )
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </span>
                        <span className="text-gray-500">
                          ({memoizedFilteredAuthors.length})
                        </span>
                      </button>
                    )}

                    {/* Danh sách tác giả với scroll */}
                    <div className="max-h-64 overflow-y-auto border-2 border-green-100 rounded-lg bg-gray-50/50 p-2 space-y-1 custom-scrollbar shadow-inner">
                      {memoizedFilteredAuthors.length > 0 ? (
                        memoizedFilteredAuthors.map((author) => {
                          const isSelected = selectedAuthors.includes(
                            author.tac_gia_id
                          );
                          return (
                            <label
                              key={author.tac_gia_id}
                              className={`flex items-center cursor-pointer p-2 rounded transition-all ${
                                isSelected
                                  ? "bg-green-50 border border-green-200"
                                  : "hover:bg-gray-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() =>
                                  handleAuthorToggle(author.tac_gia_id)
                                }
                                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500 focus:ring-2 flex-shrink-0"
                              />
                              <span className="text-sm text-gray-700 truncate flex-1 ml-2">
                                {author.ten_tac_gia}
                              </span>
                            </label>
                          );
                        })
                      ) : authorSearchQuery ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Không tìm thấy tác giả "{authorSearchQuery}"
                        </p>
                      ) : selectedCategories.length > 0 ? (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Chưa có tác giả nào trong danh mục đã chọn
                        </p>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">
                          Đang tải tác giả...
                        </p>
                      )}
                    </div>

                    {/* Xóa tất cả tác giả đã chọn */}
                    {selectedAuthors.length > 0 && (
                      <button
                        onClick={() => {
                          setSelectedAuthors([]);
                          const newParams = new URLSearchParams(searchParams);
                          newParams.delete("tac-gia");
                          setSearchParams(newParams);
                        }}
                        className="w-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50 py-1.5 px-2 rounded transition-colors font-medium"
                      >
                        <X className="w-3 h-3 inline mr-1" />
                        Xóa tất cả ({selectedAuthors.length})
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Ngôn ngữ Filter */}
              <div className="space-y-3 bg-white rounded-xl border-2 border-indigo-200/50 shadow-md hover:shadow-lg transition-all p-4">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                  <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-100 rounded-lg">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                    </div>
                    Ngôn ngữ
                    {selectedLanguages.length > 0 && (
                      <span className="ml-1 px-2 py-0.5 bg-indigo-500 text-white rounded-full text-xs font-bold shadow-sm">
                        {selectedLanguages.length}
                      </span>
                    )}
                  </label>
                  <button
                    onClick={() => setExpandedLanguages(!expandedLanguages)}
                    className="p-1 hover:bg-indigo-50 rounded-lg transition-colors"
                  >
                    {expandedLanguages ? (
                      <ChevronUp className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-indigo-600" />
                    )}
                  </button>
                </div>

                {expandedLanguages && (
                  <>
                    {/* Search box trong ngôn ngữ */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Tìm ngôn ngữ..."
                        value={languageSearchQuery}
                        onChange={(e) => setLanguageSearchQuery(e.target.value)}
                        className="pl-9 h-9 text-sm border-gray-200 focus:border-indigo-500 focus:ring-indigo-200"
                      />
                    </div>

                    {/* Select All / Deselect All */}
                    {memoizedFilteredLanguages.length > 0 && (
                      <button
                        onClick={handleSelectAllLanguages}
                        className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-indigo-200"
                      >
                        <span className="flex items-center gap-2">
                          {memoizedFilteredLanguages.every((language) =>
                            selectedLanguages.includes(language.ngon_ngu_id)
                          ) ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                          {memoizedFilteredLanguages.every((language) =>
                            selectedLanguages.includes(language.ngon_ngu_id)
                          )
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </span>
                        <span className="text-gray-500">
                          ({memoizedFilteredLanguages.length})
                        </span>
                      </button>
                    )}

                    {/* Danh sách ngôn ngữ với scroll */}
                    <div className="max-h-64 overflow-y-auto border-2 border-indigo-100 rounded-lg bg-gray-50/50 p-2 space-y-1 custom-scrollbar shadow-inner">
                      {memoizedFilteredLanguages.length > 0 ? (
                        memoizedFilteredLanguages.map((language) => {
                          const isSelected = selectedLanguages.includes(
                            language.ngon_ngu_id
                          );
                          return (
                            <label
                              key={language.ngon_ngu_id}
                              className={`flex items-center cursor-pointer p-2 rounded transition-all ${
                                isSelected
                                  ? "bg-indigo-50 border border-indigo-200"
                                  : "hover:bg-gray-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() =>
                                  handleLanguageToggle(language.ngon_ngu_id)
                                }
                                className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500 focus:ring-2 flex-shrink-0"
                              />
                              <span className="text-sm text-gray-700 truncate flex-1 ml-2">
                                {language.ten_ngon_ngu}
                              </span>
                            </label>
                          );
                        })
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">
                          {languageSearchQuery
                            ? "Không tìm thấy ngôn ngữ"
                            : "Đang tải ngôn ngữ..."}
                        </p>
                      )}
                    </div>

                    {/* Xóa tất cả ngôn ngữ đã chọn */}
                    {selectedLanguages.length > 0 && (
                      <button
                        onClick={() => {
                          setSelectedLanguages([]);
                          const newParams = new URLSearchParams(searchParams);
                          newParams.delete("languages");
                          setSearchParams(newParams);
                        }}
                        className="w-full text-xs text-red-600 hover:text-red-700 hover:bg-red-50 py-1.5 px-2 rounded transition-colors font-medium"
                      >
                        <X className="w-3 h-3 inline mr-1" />
                        Xóa tất cả ({selectedLanguages.length})
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Sort Filter */}
              <div className="space-y-3 bg-white rounded-xl border-2 border-blue-200/50 shadow-md hover:shadow-lg transition-all p-4">
                <label className="text-sm font-bold text-gray-800 flex items-center gap-2 pb-2 border-b border-blue-100">
                  <div className="p-1.5 bg-blue-100 rounded-lg">
                    <ArrowUpDown className="w-4 h-4 text-blue-600" />
                  </div>
                  Sắp xếp
                </label>
                <select
                  value={sortBy}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                    setSortBy(e.target.value)
                  }
                  className="w-full h-11 rounded-lg border-2 border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all shadow-sm hover:shadow-md"
                >
                  <option value="ten_sach-asc">Tên A-Z</option>
                  <option value="ten_sach-desc">Tên Z-A</option>
                  <option value="price-asc">Giá thấp đến cao</option>
                  <option value="price-desc">Giá cao đến thấp</option>
                  <option value="newest">Mới nhất</option>
                </select>
              </div>

              {/* Price Range Filter */}
              <div className="space-y-3 bg-white rounded-xl border-2 border-orange-200/50 shadow-md hover:shadow-lg transition-all p-4">
                <label className="text-sm font-bold text-gray-800 flex items-center gap-2 pb-2 border-b border-orange-100">
                  <div className="p-1.5 bg-orange-100 rounded-lg">
                    <DollarSign className="w-4 h-4 text-orange-600" />
                  </div>
                  Khoảng giá
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Từ"
                    value={priceRange.min || ""}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setPriceRange({
                        ...priceRange,
                        min: Number(e.target.value) || 0,
                      })
                    }
                    className="h-11 rounded-lg border-2 border-gray-200 bg-white text-gray-900 font-medium focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all shadow-sm hover:shadow-md"
                  />
                  <Input
                    type="number"
                    placeholder="Đến"
                    value={priceRange.max || ""}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setPriceRange({
                        ...priceRange,
                        max: Number(e.target.value) || 10000000,
                      })
                    }
                    className="h-11 rounded-lg border-2 border-gray-200 bg-white text-gray-900 font-medium focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all shadow-sm hover:shadow-md"
                  />
                </div>
                <div className="text-xs font-semibold text-gray-600 flex justify-between bg-gray-50 px-3 py-2 rounded-lg">
                  <span className="text-orange-600">
                    {formatPrice(priceRange.min)}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="text-orange-600">
                    {formatPrice(priceRange.max)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="text-center py-16">
            <div className="relative">
              <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-500 mx-auto mb-4"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-blue-500 animate-pulse" />
              </div>
            </div>
            <p className="text-gray-600 text-lg font-medium">
              Đang tải sách...
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6 flex items-center justify-between flex-wrap gap-4">
              <div>
                <p className="text-gray-700 text-lg">
                  <span className="font-bold text-blue-600">
                    {filteredBooks.length}
                  </span>{" "}
                  cuốn sách
                  {searchQuery && (
                    <span className="text-gray-600">
                      {" "}
                      cho "
                      <span className="font-semibold text-gray-900">
                        {searchQuery}
                      </span>
                      "
                    </span>
                  )}
                </p>
              </div>
              {filteredBooks.length > 0 && (
                <div className="text-sm text-gray-500">
                  Trang {currentPage} / {totalPages}
                </div>
              )}
            </div>

            {currentBooks.length > 0 ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-4 mb-8">
                  {currentBooks.map((book) => (
                    <BookCard key={book.sach_id} book={book} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <Pagination>
                    <PaginationContent>
                      {/* Nút Đầu */}
                      <PaginationItem>
                        <PaginationLink
                          href="#"
                          size="default"
                          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            setCurrentPage(1);
                          }}
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : ""
                          }
                        >
                          Đầu
                        </PaginationLink>
                      </PaginationItem>
                      {/* Nút Trước */}
                      <PaginationItem>
                        <PaginationLink
                          href="#"
                          size="default"
                          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            if (currentPage > 1)
                              setCurrentPage(currentPage - 1);
                          }}
                          className={
                            currentPage === 1
                              ? "pointer-events-none opacity-50"
                              : "gap-1 pl-2.5"
                          }
                        >
                          <ChevronLeft className="h-4 w-4" />
                          <span>Trước</span>
                        </PaginationLink>
                      </PaginationItem>
                      {/* Các số trang */}
                      {[...Array(totalPages)].map((_, index) => {
                        const page = index + 1;
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <PaginationItem key={page}>
                              <PaginationLink
                                href="#"
                                size="icon"
                                onClick={(
                                  e: React.MouseEvent<HTMLAnchorElement>
                                ) => {
                                  e.preventDefault();
                                  setCurrentPage(page);
                                }}
                                isActive={currentPage === page}
                              >
                                {page}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return (
                            <PaginationItem key={page}>
                              <span className="px-2">...</span>
                            </PaginationItem>
                          );
                        }
                        return null;
                      })}
                      {/* Nút Sau */}
                      <PaginationItem>
                        <PaginationLink
                          href="#"
                          size="default"
                          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            if (currentPage < totalPages)
                              setCurrentPage(currentPage + 1);
                          }}
                          className={
                            currentPage === totalPages
                              ? "pointer-events-none opacity-50"
                              : "gap-1 pr-2.5"
                          }
                        >
                          <span>Sau</span>
                          <ChevronRight className="h-4 w-4" />
                        </PaginationLink>
                      </PaginationItem>
                      {/* Nút Cuối */}
                      <PaginationItem>
                        <PaginationLink
                          href="#"
                          size="default"
                          onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                            e.preventDefault();
                            setCurrentPage(totalPages);
                          }}
                          className={
                            currentPage === totalPages
                              ? "pointer-events-none opacity-50"
                              : ""
                          }
                        >
                          Cuối
                        </PaginationLink>
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
              </>
            ) : (
              <div className="text-center py-16 bg-white rounded-2xl border-2 border-gray-100 shadow-sm">
                <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-12 h-12 text-blue-500" />
                </div>
                <h4 className="text-2xl font-bold mb-3 text-gray-900">
                  Không tìm thấy sách
                </h4>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  Không có sách nào phù hợp với bộ lọc của bạn. Hãy thử điều
                  chỉnh bộ lọc hoặc tìm kiếm với từ khóa khác.
                </p>
                <Button
                  onClick={handleClearFilters}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-2 rounded-lg shadow-md hover:shadow-lg transition-all"
                >
                  <X className="w-4 h-4 mr-2" />
                  Xóa bộ lọc và xem tất cả
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default UserSach;
