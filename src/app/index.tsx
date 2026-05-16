import React, { useEffect, useState } from 'react';
import { View, StyleSheet, Text } from 'react-native';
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

export default function BrainDumpScreen() {
  const [recordingState, setRecordingState] = useState<'idle' | 'recording'>('idle');
  
  // 0: idle, 1: recording
  const isRecording = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    // Hiệu ứng "Thở" (Breathing animation) khi chờ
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
      borderRadius: isRecording.value ? withTiming(24) : withTiming(38), // Biến thành hình vuông bo góc khi thu âm (giống camera iOS)
    };
  });

  const toggleRecording = () => {
    if (recordingState === 'idle') {
      isRecording.value = 1;
      setRecordingState('recording');
      // TODO: Haptic Feedback (Light) + Start Whisper recording
    } else {
      isRecording.value = 0;
      setRecordingState('idle');
      // TODO: Haptic Feedback (Heavy) + Stop Whisper recording & trigger AI
    }
  };

  const tapGesture = Gesture.Tap()
    .onEnd(() => {
      runOnJS(toggleRecording)();
    });

  return (
    <View style={styles.container}>
      <Text style={styles.headerText}>BRAIN DUMP</Text>
      
      <View style={styles.centerContainer}>
        <GestureDetector gesture={tapGesture}>
          <Animated.View style={styles.touchArea}>
            <Animated.View style={[styles.pulseRing, idleAnimatedStyle]} />
            <Animated.View style={[styles.coreButton, coreAnimatedStyle]} />
          </Animated.View>
        </GestureDetector>
      </View>
      
      <Text style={styles.hintText}>
        {recordingState === 'idle' ? 'Chạm để nói' : 'Đang nghe... Chạm để kết thúc'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505', // OLED Black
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
    bottom: 100,
    fontWeight: '500',
    letterSpacing: 1,
  },
});
