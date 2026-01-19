import express from 'express';
import http from 'http';
import dotenv from 'dotenv';
import Routes from './routes/index.js';
import cors from 'cors';
import { startAllCronJobs, stopAllCronJobs } from './services/cronJobs.service.js';

const app = express();
dotenv.config();

// Trust proxy - QUAN TRỌNG: Phải đặt TRƯỚC các middleware khác
// Cho phép Express tin tưởng proxy headers từ Cloudflare, ngrok, etc.
app.set('trust proxy', true);

// Middleware để xử lý ngrok warning page và các request từ SePay
app.use((req, res, next) => {
    // Bỏ qua ngrok warning bằng cách thêm header
    if (req.headers['ngrok-skip-browser-warning']) {
        delete req.headers['ngrok-skip-browser-warning'];
    }
    // Thêm header để bypass ngrok warning
    res.setHeader('ngrok-skip-browser-warning', 'true');

    // Log chi tiết cho các request đến sepay routes
    if (req.path.includes('sepay') || req.path === '/ipn') {
        console.log('=== SePay Request ===');
        console.log('Method:', req.method);
        console.log('Path:', req.path);
        console.log('Full URL:', req.url);
        console.log('Query:', req.query);
        console.log('Headers:', JSON.stringify(req.headers, null, 2));
    }

    next();
});

// Cấu hình CORS để hỗ trợ cả localhost và production
app.use(cors({
    origin: true, // Cho phép tất cả origins (Cloudflare có thể thay đổi origin)
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Forwarded-For', 'CF-Connecting-IP']
}));
app.use(express.json({ limit: '50mb' })); //giới hạn kích thước body request là 50mb
app.use(express.urlencoded({ extended: true, limit: '50mb' })); //giới hạn kích thước body request là 50mb

// Middleware để xử lý proxy headers từ Cloudflare
app.use((req, res, next) => {
    // Với trust proxy đã được set, Express sẽ tự động lấy IP từ headers
    // Tạo custom property để lưu IP từ Cloudflare (nếu có)
    if (req.headers['cf-connecting-ip']) {
        req.clientIp = req.headers['cf-connecting-ip'];
    } else {
        // Fallback về req.ip (Express tự động set khi có trust proxy)
        req.clientIp = req.ip || req.connection.remoteAddress;
    }
    
    // Protocol sẽ được Express tự động set khi có trust proxy
    // Không cần set req.protocol trực tiếp vì nó cũng là getter-only
    next();
});

// Middleware để log tất cả requests (debug)
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
    if (Object.keys(req.query).length > 0) {
        console.log('Query:', req.query);
    }
    if (req.headers['cf-connecting-ip']) {
        console.log('Cloudflare IP:', req.headers['cf-connecting-ip']);
    }
    next();
});

// Serve static files từ thư mục uploads
app.use('/uploads', express.static('uploads'));

Routes(app);//dường dẫn all router

// Error handling middleware - phải đặt SAU routes
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0'; // Listen trên tất cả interfaces để có thể truy cập từ bên ngoài
const server = http.createServer(app);

// Xử lý lỗi server
server.on('error', (err) => {
    console.error('Server error:', err);
    if (err.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use`);
        process.exit(1);
    }
});

// Xử lý uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

// Xử lý unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Xử lý graceful shutdown - dừng cron jobs khi server shutdown
process.on('SIGTERM', () => {
    console.log('\n📴 SIGTERM signal received: closing HTTP server and stopping cron jobs');
    stopAllCronJobs();
    server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('\n📴 SIGINT signal received: closing HTTP server and stopping cron jobs');
    stopAllCronJobs();
    server.close(() => {
        console.log('✅ HTTP server closed');
        process.exit(0);
    });
});

server.listen(PORT, HOST, () => {
    console.log(`✅ Server running on http://${HOST}:${PORT}`);
    console.log(`📍 Local access: http://localhost:${PORT}`);
    if (process.env.FRONTEND_URL && process.env.FRONTEND_URL.includes('dh52111411.id.vn')) {
        console.log(`🌐 Production URL: https://api.dh52111411.id.vn`);
        console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL}`);
    }
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    
    // Khởi động cron jobs sau khi server đã chạy
    startAllCronJobs();
});

export default server;