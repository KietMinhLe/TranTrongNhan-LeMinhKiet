import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useUserAuth } from "../../hooks/useUserAuth";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Lock, Mail, Loader2, User, Eye, EyeOff } from "lucide-react";
import { GoogleLogin } from "@react-oauth/google";

// Component nút đăng nhập bằng Google
const GoogleLoginButton = ({
  onSuccess,
  disabled,
}: {
  onSuccess: (idToken: string) => Promise<void>;
  disabled: boolean;
}) => {
  const googleButtonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Style GoogleLogin button để giống với Facebook button
    if (googleButtonRef.current && !disabled) {
      const styleGoogleButton = () => {
        const googleButton = googleButtonRef.current?.querySelector(
          'div[role="button"]'
        ) as HTMLElement;
        if (googleButton) {
          // Style giống với Facebook button
          googleButton.style.width = "100%";
          googleButton.style.maxWidth = "100%";
          googleButton.style.height = "44px";
          googleButton.style.minHeight = "44px";
          googleButton.style.borderRadius = "6px";
          googleButton.style.border = "1px solid #d1d5db";
          googleButton.style.backgroundColor = "white";
          googleButton.style.display = "flex";
          googleButton.style.alignItems = "center";
          googleButton.style.justifyContent = "flex-start";
          googleButton.style.cursor = "pointer";
          googleButton.style.fontSize = "14px";
          googleButton.style.fontWeight = "500";
          googleButton.style.fontFamily = "Roboto, 'Google Sans', Arial, sans-serif";
          googleButton.style.padding = "0 12px";
          googleButton.style.visibility = "visible";
          googleButton.style.opacity = "1";
          googleButton.style.minWidth = "0";
          googleButton.style.boxSizing = "border-box";
          googleButton.style.overflow = "hidden";
          googleButton.style.textOverflow = "ellipsis";
          
          // Style text bên trong để đảm bảo font đồng bộ và không bị tràn
          const textElements = googleButton.querySelectorAll('span, div');
          textElements.forEach((el) => {
            const htmlEl = el as HTMLElement;
            if (htmlEl.textContent && htmlEl.textContent.trim() && !htmlEl.querySelector('img, svg')) {
              htmlEl.style.fontSize = "14px";
              htmlEl.style.fontWeight = "500";
              htmlEl.style.fontFamily = "Roboto, 'Google Sans', Arial, sans-serif";
              htmlEl.style.color = "#374151";
              htmlEl.style.overflow = "hidden";
              htmlEl.style.textOverflow = "ellipsis";
              htmlEl.style.whiteSpace = "nowrap";
              htmlEl.style.maxWidth = "100%";
            }
          });
          
          // Đảm bảo container bên trong không bị tràn
          const innerContainers = googleButton.querySelectorAll('div');
          innerContainers.forEach((container) => {
            const htmlContainer = container as HTMLElement;
            if (htmlContainer !== googleButton) {
              htmlContainer.style.maxWidth = "100%";
              htmlContainer.style.overflow = "hidden";
              htmlContainer.style.flexShrink = "1";
            }
          });
          return true;
        }
        return false;
      };
      
      // Thử style ngay
      if (!styleGoogleButton()) {
        // Nếu chưa render, thử lại sau một chút
        const timeout1 = setTimeout(() => {
          if (!styleGoogleButton()) {
            setTimeout(styleGoogleButton, 200);
          }
        }, 100);
        
        return () => clearTimeout(timeout1);
      }
    }
  }, [disabled]);

  if (disabled) {
    return (
      <Button
        className="w-full h-11 rounded-md border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 cursor-not-allowed opacity-50 flex items-center justify-center gap-2 font-medium text-gray-700 dark:text-gray-200"
        disabled
      >
        <Loader2 className="h-5 w-5 animate-spin" />
      </Button>
    );
  }

  return (
    <div className="flex-1 min-w-0 w-full max-w-full overflow-hidden" ref={googleButtonRef} style={{ minHeight: '44px', maxHeight: '44px' }}>
      <GoogleLogin
        onSuccess={async (credentialResponse) => {
          if (credentialResponse.credential) {
            await onSuccess(credentialResponse.credential);
          }
        }}
        onError={() => {
          console.error("Google login failed");
        }}
        useOneTap={false}
        theme="outline"
        size="large"
        text="signin_with"
        shape="rectangular"
        width="100%"
      />
    </div>
  );
};

const UserLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [fbLoading, setFbLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, loginFacebook, loginGoogle, isAuthenticated } = useUserAuth();
  const navigate = useNavigate();

  // Nếu đã đăng nhập thì redirect về trang chủ (chỉ một lần)
  useEffect(() => {
    if (isAuthenticated) {
      // Sử dụng replace để tránh quay lại trang login
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(""); // Xóa lỗi cũ

    if (!email || !password) {
      setError("Vui lòng nhập đầy đủ thông tin");
      return;
    }

    setLoading(true);
    try {
      const success = await login(email, password);

      if (success) {
        // Xóa dữ liệu trong form sau khi đăng nhập thành công
        setEmail("");
        setPassword("");

        // Đợi một chút để đảm bảo state đã được cập nhật
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 100);
      } else {
        setError(
          "Đăng nhập thất bại. Vui lòng kiểm tra lại email và mật khẩu."
        );
        setLoading(false);
      }
    } catch (error: unknown) {
      console.error("Login submit error:", error);
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      const errorMessage =
        axiosError.response?.data?.message ||
        axiosError.message ||
        "Có lỗi xảy ra khi đăng nhập";
      setError(errorMessage);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-blue-50 dark:from-slate-950 dark:to-slate-900 p-4">
      <div className="w-full max-w-lg space-y-8">
        {/* Logo/Header Section */}
        <div className="text-center space-y-4">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg shadow-blue-500/20">
            <User className="h-10 w-10 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent dark:from-blue-400 dark:to-blue-500">
              Đăng nhập
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Chào mừng bạn trở lại
            </p>
          </div>
        </div>

        {/* Login Card */}
        <Card className="border shadow-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl font-semibold text-center text-slate-900 dark:text-slate-100">
              Đăng nhập tài khoản
            </CardTitle>
            <CardDescription className="text-center text-slate-600 dark:text-slate-300">
              Nhập thông tin đăng nhập của bạn để tiếp tục
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="space-y-5"
              autoComplete="off"
            >
              {/* Error Message */}
              {error && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-md text-sm">
                  {error}
                </div>
              )}

              {/* Email Input */}
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="text-sm font-medium flex items-center gap-2 text-slate-900 dark:text-slate-100"
                >
                  <Mail className="h-4 w-4" />
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="your.email@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError(""); // Xóa lỗi khi người dùng nhập
                    }}
                    className="pl-10 h-11"
                    disabled={loading}
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="text-sm font-medium flex items-center gap-2 text-slate-900 dark:text-slate-100"
                >
                  <Lock className="h-4 w-4" />
                  Mật khẩu
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground z-10" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError(""); // Xóa lỗi khi người dùng nhập
                    }}
                    className="pl-10 pr-10 h-11"
                    disabled={loading}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    disabled={loading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-11 text-base font-medium bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 transition-all"
                disabled={loading || fbLoading || googleLoading}
                size="lg"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Đang đăng nhập...
                  </>
                ) : (
                  <>
                    <User className="mr-2 h-5 w-5" />
                    Đăng nhập
                  </>
                )}
              </Button>
            </form>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-300 dark:border-slate-700" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-slate-900 px-2 text-slate-600 dark:text-slate-400">
                  Hoặc
                </span>
              </div>
            </div>

            {/* Social Login Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              {/* Facebook Login Button */}
              <Button
                type="button"
                onClick={async () => {
                  setFbLoading(true);
                  setError("");
                  try {
                    const success = await loginFacebook();
                    if (success) {
                      setEmail("");
                      setPassword("");
                      setFbLoading(false);
                      setTimeout(() => {
                        navigate("/", { replace: true });
                      }, 500);
                    } else {
                      setFbLoading(false);
                    }
                  } catch (error: unknown) {
                    console.error("Facebook login error:", error);
                    const errorMessage = "Có lỗi xảy ra khi đăng nhập Facebook";
                    setError(errorMessage);
                    setFbLoading(false);
                  }
                }}
                className="flex-1 h-11 min-h-[44px] max-h-[44px] rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 transition-all duration-200 flex items-center justify-center gap-2 font-medium text-sm px-3 py-2 overflow-hidden"
                disabled={loading || fbLoading || googleLoading}
              >
                {fbLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin flex-shrink-0" />
                ) : (
                  <>
                    <div className="w-5 h-5 rounded-full bg-[#1877F2] flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-xs font-bold">f</span>
                    </div>
                    <span className="text-sm font-medium whitespace-nowrap truncate" style={{ fontFamily: "Roboto, 'Google Sans', Arial, sans-serif" }}>
                      Đăng nhập bằng Facebook
                    </span>
                  </>
                )}
              </Button>

              {/* Google Login Button */}
              <div className="flex-1 min-w-0 w-full max-w-full overflow-hidden">
                <GoogleLoginButton
                  onSuccess={async (idToken: string) => {
                    setGoogleLoading(true);
                    setError("");
                    try {
                      const success = await loginGoogle(idToken);
                      if (success) {
                        setEmail("");
                        setPassword("");
                        setGoogleLoading(false);
                        setTimeout(() => {
                          navigate("/", { replace: true });
                        }, 500);
                      } else {
                        setGoogleLoading(false);
                      }
                    } catch (error: unknown) {
                      console.error("Google login error:", error);
                      const errorMessage = "Có lỗi xảy ra khi đăng nhập Google";
                      setError(errorMessage);
                      setGoogleLoading(false);
                    }
                  }}
                  disabled={loading || fbLoading || googleLoading}
                />
              </div>
            </div>

            {/* Forgot Password Link */}
            <div className="mt-4 text-center text-sm">
              <Link
                to="/quen-mat-khau"
                className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Quên mật khẩu?
              </Link>
            </div>

            {/* Register Link */}
            <div className="mt-6 text-center text-sm">
              <span className="text-slate-600 dark:text-slate-300">
                Chưa có tài khoản?{" "}
              </span>
              <Link
                to="/dang-ky"
                className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
              >
                Đăng ký ngay
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center">
          <Badge variant="outline" className="text-xs">
            Bảo mật • An toàn • Tin cậy
          </Badge>
        </div>
      </div>
    </div>
  );
};

export default UserLogin;
