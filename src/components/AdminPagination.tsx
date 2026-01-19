import React from "react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "./ui/pagination";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface AdminPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const AdminPagination: React.FC<AdminPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-6">
      <Pagination>
        <PaginationContent>
          {/* Nút Đầu */}
          <PaginationItem>
            <PaginationLink
              href="#"
              size="default"
              onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                e.preventDefault();
                onPageChange(1);
              }}
              className={
                currentPage === 1 ? "pointer-events-none opacity-50" : ""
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
                if (currentPage > 1) onPageChange(currentPage - 1);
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
                    onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                      e.preventDefault();
                      onPageChange(page);
                    }}
                    isActive={currentPage === page}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              );
            } else if (page === currentPage - 2 || page === currentPage + 2) {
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
                if (currentPage < totalPages) onPageChange(currentPage + 1);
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
                onPageChange(totalPages);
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
    </div>
  );
};

export default AdminPagination;
