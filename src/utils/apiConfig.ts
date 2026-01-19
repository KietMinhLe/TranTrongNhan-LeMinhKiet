/**
 * Utility function để tự động detect môi trường và chọn API URL phù hợp
 * - Nếu có VITE_API_BASE_URL trong env, dùng nó
 * - Nếu đang chạy trên localhost hoặc IP private (192.168.x.x, 10.x.x.x, 172.16-31.x.x), 
 *   dùng http://localhost:5000 để gọi trực tiếp backend
 * - Mặc định dùng domain production
 * 
 * LƯU Ý: 
 * - Trên localhost hoặc IP private (ví dụ: 192.168.111.1): Dùng http://localhost:5000 
 *   (backend phải có CORS cho phép localhost và IP private)
 * - Trên production: Dùng https://api.dh52111411.id.vn
 * - Có thể override bằng cách set VITE_API_BASE_URL trong file .env.local
 */
export const getApiBaseUrl = (): string => {
  // Nếu có biến môi trường, ưu tiên dùng nó
  if (import.meta.env.VITE_API_BASE_URL) {
    const envUrl = import.meta.env.VITE_API_BASE_URL;
    // Nếu env URL là rỗng, sẽ detect tự động bên dưới
    if (envUrl && envUrl.trim() !== '') {
      return envUrl;
    }
  }
  
  // Tự động detect localhost và IP local để dùng backend local
  // Trong dev mode, gọi trực tiếp đến backend local (cần CORS)
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    // Detect localhost
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '';
    
    // Detect IP private (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
    // Bao gồm cả IP cụ thể như 192.168.111.1 và IP của máy bạn
    const isPrivateIP = hostname.startsWith('192.168.') ||
                       hostname.startsWith('10.') ||
                       (hostname.startsWith('172.') && 
                        parseInt(hostname.split('.')[1] || '0') >= 16 && 
                        parseInt(hostname.split('.')[1] || '0') <= 31);
    
    // Nếu là localhost hoặc IP private, dùng backend local
    if (isLocalhost || isPrivateIP) {
      console.log('[API Config] Local IP detected:', hostname, '- using local API (http://localhost:5000)');
      // Dùng backend local - đảm bảo backend đang chạy trên port 5000 và có CORS
      return 'http://localhost:5000';
    }
  }
  
  // Mặc định dùng domain production
  return 'https://api.dh52111411.id.vn';
};

