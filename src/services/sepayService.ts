// Import hàm getApiBaseUrl từ apiConfig để đảm bảo nhất quán
import { getApiBaseUrl } from '../utils/apiConfig';

export interface CreatePaymentFormRequest {
  orderId: string;
  amount: number;
  orderDescription?: string;
  paymentMethod?: string;
}

export interface CreatePaymentFormResponse {
  message: string;
  success: boolean;
  data: {
    checkoutUrl: string;
    formFields: Record<string, string>;
    orderId: string;
  };
}

/**
 * Tạo form thanh toán SePay
 */
export const createSepayPaymentForm = async (
  request: CreatePaymentFormRequest
): Promise<CreatePaymentFormResponse> => {
  try {
    // Dùng getApiBaseUrl() để tự động detect môi trường
    // Trên localhost: http://localhost:5000
    // Trên production: https://api.dh52111411.id.vn
    const apiUrl = getApiBaseUrl();
    const url = `${apiUrl}/sepay/create_payment_form`;
    
    console.log('SePay API URL:', url);
    console.log('SePay Request:', request);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch {
        // Nếu không parse được JSON, dùng status text
        errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error creating SePay payment form:', error);
    throw error;
  }
};
