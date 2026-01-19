import { useState, useEffect, useRef, useMemo, useCallback } from 'react';

interface SpeechRecognitionHook {
  isListening: boolean;
  transcript: string;
  error: string | null;
  startListening: () => void;
  stopListening: () => void;
  resetTranscript: () => void;
  browserSupportsSpeechRecognition: boolean;
}

// Types cho Speech Recognition API
// Note: Speech Recognition API types are not fully standardized
// Using a more flexible approach to match actual browser implementation
interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  readonly length: number;
  readonly isFinal: boolean;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInstance;
}

// Khai báo types cho Speech Recognition API
declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export const useSpeechRecognition = (
  onResult?: (transcript: string) => void
): SpeechRecognitionHook => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onResultRef = useRef(onResult);

  // Cập nhật callback ref khi onResult thay đổi
  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  // Kiểm tra browser hỗ trợ Speech Recognition
  const browserSupportsSpeechRecognition = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.SpeechRecognition !== undefined || window.webkitSpeechRecognition !== undefined),
    []
  );

  useEffect(() => {
    if (!browserSupportsSpeechRecognition) {
      setError('Trình duyệt của bạn không hỗ trợ nhận diện giọng nói. Vui lòng sử dụng Chrome, Edge hoặc Safari.');
      return;
    }

    // Khởi tạo Speech Recognition
    const SpeechRecognitionConstructor =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognitionConstructor) {
      setError('Không thể khởi tạo Speech Recognition API.');
      return;
    }

    const recognition = new SpeechRecognitionConstructor();

    recognition.continuous = false; // Chỉ nhận diện một lần, dừng sau khi người dùng ngừng nói
    recognition.interimResults = false; // Chỉ trả về kết quả cuối cùng
    recognition.lang = 'vi-VN'; // Ngôn ngữ tiếng Việt (hoặc 'en-US' cho tiếng Anh)
    recognition.maxAlternatives = 1; // Chỉ lấy 1 kết quả tốt nhất

    recognition.onstart = () => {
      setIsListening(true);
      setError(null);
      setTranscript('');
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      try {
        const current = event.resultIndex;
        const results = event.results;
        
        // Lấy kết quả hiện tại - sử dụng item() method hoặc array access
        const result = results.item ? results.item(current) : (results as unknown as SpeechRecognitionResult[])[current];
        
        if (result && result.length > 0) {
          // Lấy alternative đầu tiên (kết quả tốt nhất)
          const alternative = result.item ? result.item(0) : (result as unknown as SpeechRecognitionAlternative[])[0];
          
          if (alternative?.transcript) {
            const transcriptText = alternative.transcript.trim();
            if (transcriptText) {
              setTranscript(transcriptText);
              
              // Gọi callback nếu có (sử dụng ref để tránh stale closure)
              if (onResultRef.current) {
                onResultRef.current(transcriptText);
              }
            }
          }
        }
      } catch (err) {
        console.error('Error processing speech recognition result:', err);
        setError('Lỗi xử lý kết quả nhận diện giọng nói.');
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false);
      
      let errorMessage = 'Đã xảy ra lỗi khi nhận diện giọng nói.';
      
      switch (event.error) {
        case 'no-speech':
          errorMessage = 'Không phát hiện giọng nói. Vui lòng thử lại.';
          break;
        case 'audio-capture':
          errorMessage = 'Không thể truy cập microphone. Vui lòng kiểm tra quyền truy cập.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone bị chặn. Vui lòng cấp quyền truy cập microphone.';
          break;
        case 'network':
          errorMessage = 'Lỗi kết nối mạng. Vui lòng kiểm tra kết nối.';
          break;
        case 'aborted':
          errorMessage = 'Nhận diện giọng nói đã bị hủy.';
          break;
        case 'service-not-allowed':
          errorMessage = 'Dịch vụ nhận diện giọng nói không được phép.';
          break;
        default:
          errorMessage = `Lỗi: ${event.error}`;
      }
      
      setError(errorMessage);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    // Cleanup
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore errors during cleanup
        }
      }
    };
  }, [browserSupportsSpeechRecognition]);

  const startListening = useCallback(() => {
    if (recognitionRef.current && !isListening) {
      try {
        setError(null);
        recognitionRef.current.start();
      } catch (err) {
        const error = err as Error;
        if (error.message && error.message.includes('already started')) {
          // Recognition đã được start, không làm gì
          return;
        }
        setError('Không thể bắt đầu nhận diện giọng nói. Vui lòng thử lại.');
      }
    }
  }, [isListening]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore errors when stopping
      }
      setIsListening(false);
    }
  }, [isListening]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    resetTranscript,
    browserSupportsSpeechRecognition,
  };
};

