import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const MODEL_URL = 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-tiny.bin';
const MODEL_PATH = `${FileSystem.documentDirectory}ggml-tiny.bin`;

export function useWhisper() {
  const [context, setContext] = useState<any>(null);
  const [isReady, setIsReady] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    if (Platform.OS === 'web') {
      console.log('Whisper is not supported on Web.');
      setIsReady(true); // Để UI không bị kẹt ở màn hình loading
      return;
    }

    async function loadModel() {
      try {
        // Import động để tránh lỗi trên Web
        const { initWhisper } = require('whisper.rn');
        const fileInfo = await FileSystem.getInfoAsync(MODEL_PATH);
        
        // Nếu file tồn tại, kiểm tra dung lượng
        let exists = fileInfo.exists;
        if (exists && fileInfo.size !== undefined) {
          // Model ggml-tiny.bin chuẩn khoảng 77MB (77,691,713 bytes)
          if (fileInfo.size < 77000000) {
            console.log('Model bị lỗi hoặc chưa tải xong (sai dung lượng). Đang tải lại...');
            await FileSystem.deleteAsync(MODEL_PATH);
            exists = false;
          } else {
            console.log('Model exists, size:', fileInfo.size);
          }
        }

        if (!exists) {
          console.log('Downloading Whisper model (tiny) from:', MODEL_URL);
          const downloadResumable = FileSystem.createDownloadResumable(
            MODEL_URL,
            MODEL_PATH,
            {},
            (progressEvent) => {
              const progress = progressEvent.totalBytesWritten / progressEvent.totalBytesExpectedToWrite;
              setDownloadProgress(Math.round(progress * 100));
            }
          );
          const result = await downloadResumable.downloadAsync();
          if (!result || result.status !== 200) {
            throw new Error(`Download failed with status ${result?.status}`);
          }
          console.log('Download complete! Size:', result.headers['Content-Length'] || 'unknown');
        } else {
          setDownloadProgress(100);
          console.log('Model exists, size:', fileInfo.size);
        }

        const cleanPath = MODEL_PATH.startsWith('file://') 
          ? MODEL_PATH.slice(7) 
          : MODEL_PATH;

        console.log('Initializing Whisper with path:', cleanPath);
        
        const whisperContext = await initWhisper({
          filePath: cleanPath,
        });
        
        if (whisperContext) {
          setContext(whisperContext);
          setIsReady(true);
          console.log('Whisper is Ready!');
        } else {
          throw new Error('Whisper context is null');
        }
      } catch (error) {
        console.error('Failed to initialize Whisper:', error);
      }
    }

    loadModel();
  }, []);

  return { context, isReady, downloadProgress };
}

