import React, { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, Text, Alert } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  withSpring,
  runOnJS
} from 'react-native-reanimated';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Buffer } from 'buffer';
import { useWhisper } from '../hooks/useWhisper';

// Hàm gắn tiêu đề 44-byte WAV chuẩn cho dữ liệu PCM thô
function addWavHeader(rawPcmBuffer: Buffer, sampleRate: number = 16000, bitsPerSample: number = 16, numChannels: number = 1): Buffer {
  const numBytes = rawPcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + numBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * numChannels * bitsPerSample) / 8, 28);
  header.writeUInt16LE((numChannels * bitsPerSample) / 8, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(numBytes, 40);

  return Buffer.concat([header, rawPcmBuffer]);
}

export default function BrainDumpScreen() {
  const { context, isReady, downloadProgress } = useWhisper();
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [transcript, setTranscript] = useState('');
  const sessionRef = useRef<any>(null);
  
  // 0: idle, 1: recording
  const isRecording = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    // Xin quyền Micro ngay khi mở app
    (async () => {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Cấp quyền Micro', 'App cần quyền micro để nghe bạn nói.');
      }
    })();

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.2, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.15, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.05, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const idleAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: isRecording.value ? withSpring(1.8) : pulseScale.value }],
      opacity: isRecording.value ? withTiming(0.4) : pulseOpacity.value,
    };
  });

  const coreAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: isRecording.value ? withSpring(0.85) : withSpring(1) }],
      backgroundColor: isRecording.value ? withTiming('#ff3b30') : withTiming('#ffffff'),
      borderRadius: isRecording.value ? withTiming(24) : withTiming(38),
    };
  });

  const startRecording = async () => {
    if (!context || !isReady) {
      Alert.alert('Chưa sẵn sàng', 'Model AI đang được tải xuống hoặc khởi tạo...');
      return;
    }
    
    try {
      setTranscript('');
      setRecordingState('recording');
      isRecording.value = 1;
      
      // Thiết lập Recording với expo-av
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Cấu hình ghi âm chuẩn WAV 16kHz, 16-bit, mono
      const recordingOptions: any = {
        android: {
          extension: '.wav',
          outputFormat: Audio.AndroidOutputFormat.PCM_16BIT,
          audioEncoder: Audio.AndroidAudioEncoder.PCM,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 256000,
        },
        ios: {
          extension: '.wav',
          audioQuality: Audio.IOSAudioQuality.HIGH,
          sampleRate: 16000,
          numberOfChannels: 1,
          bitRate: 256000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
      };

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync(recordingOptions);
      await recording.startAsync();
      sessionRef.current = recording;
      
      console.log('🎤 Started recording with custom 16kHz WAV options...');
    } catch (error) {
      console.error('Failed to start recording', error);
      setRecordingState('idle');
      isRecording.value = 0;
    }
  };

  const stopRecording = async () => {
    if (sessionRef.current) {
      setRecordingState('processing');
      isRecording.value = 0;
      
      try {
        console.log('🛑 Stopping recording...');
        await sessionRef.current.stopAndUnloadAsync();
        const uri = sessionRef.current.getURI();
        console.log('✅ Recording saved at:', uri);

        if (uri && context) {
          // 1. Đọc dữ liệu PCM thô dạng Base64 từ bộ nhớ đệm
          const cleanUri = uri.startsWith('file://') ? uri : `file://${uri}`;
          const rawBase64 = await FileSystem.readAsStringAsync(cleanUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          
          // 2. Chuyển thành Buffer, chèn 44-byte WAV header chuẩn
          const rawBuffer = Buffer.from(rawBase64, 'base64');
          const wavBuffer = addWavHeader(rawBuffer, 16000, 16, 1);
          const wavBase64 = wavBuffer.toString('base64');
          
          // 3. Ghi đè file WAV hoàn chỉnh ra bộ nhớ đệm mới
          const fixedWavUri = `${FileSystem.cacheDirectory}Audio/fixed_transcription.wav`;
          
          // Tạo thư mục cha nếu chưa tồn tại
          const dirInfo = await FileSystem.getInfoAsync(`${FileSystem.cacheDirectory}Audio`);
          if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(`${FileSystem.cacheDirectory}Audio`, { intermediates: true });
          }
          
          await FileSystem.writeAsStringAsync(fixedWavUri, wavBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });

          console.log('🤖 Transcribing with Whisper from patched WAV path:', fixedWavUri);
          const { promise } = context.transcribe(fixedWavUri, {
            language: 'vi',
            onProgress: (progress) => {
              console.log(`Transcription progress: ${progress}%`);
            }
          });
          
          const { result } = await promise;
          setTranscript(result);
          console.log('✨ Final Transcript:', result);
        }
      } catch (error) {
        console.error('Failed to stop/transcribe', error);
      } finally {
        sessionRef.current = null;
        setRecordingState('idle');
      }
    }
  };

  const toggleRecording = () => {
    if (recordingState === 'idle') {
      startRecording();
    } else if (recordingState === 'recording') {
      stopRecording();
    }
  };

  const tapGesture = Gesture.Tap()
    .onEnd(() => {
      runOnJS(toggleRecording)();
    });

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>BRAIN DUMP</Text>
      
      {!isReady ? (
        <View style={styles.loadingContainer}>
          <Animated.View style={[styles.loadingCircle, idleAnimatedStyle]} />
          <Text style={styles.loadingText}>Đang chuẩn bị AI...</Text>
          <Text style={styles.progressText}>{downloadProgress}%</Text>
        </View>
      ) : (
        <>
          <View style={styles.centerContainer}>
            <GestureDetector gesture={tapGesture}>
              <Animated.View style={styles.touchArea}>
                <Animated.View style={[styles.pulseRing, idleAnimatedStyle]} />
                <Animated.View style={[styles.coreButton, coreAnimatedStyle]} />
              </Animated.View>
            </GestureDetector>
          </View>
          
          <Text style={styles.hintText}>
            {recordingState === 'idle' 
              ? 'Chạm để nói' 
              : recordingState === 'recording'
                ? 'Đang nghe... Chạm để kết thúc'
                : 'AI đang xử lý...'}
          </Text>

          {transcript ? (
            <View style={styles.transcriptContainer}>
              <Text style={styles.transcriptText}>"{transcript}"</Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    color: 'rgba(255,255,255,0.15)',
    fontSize: 22,
    fontWeight: '800',
    position: 'absolute',
    top: 100,
    letterSpacing: 4,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  touchArea: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#ffffff',
  },
  coreButton: {
    width: 76,
    height: 76,
    backgroundColor: '#ffffff',
    shadowColor: '#ffffff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  hintText: {
    color: 'rgba(255,255,255,0.3)',
    fontSize: 16,
    position: 'absolute',
    bottom: 150,
    fontWeight: '500',
    letterSpacing: 1,
  },
  transcriptContainer: {
    position: 'absolute',
    bottom: 80,
    width: '100%',
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  transcriptText: {
    color: '#00ff88',
    fontSize: 18,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 26,
    textShadowColor: 'rgba(0, 255, 136, 0.3)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: 20,
  },
  loadingText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  progressText: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  }
});
