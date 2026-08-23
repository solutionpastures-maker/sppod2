import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  LayoutChangeEvent,
} from 'react-native';

interface SeekBarProps {
  progress: number; // Current position in seconds
  duration: number; // Total duration in seconds
  onSeek: (position: number) => void; // Called when user seeks
  onSeeking?: (position: number) => void; // Called while user is seeking
  onSeekStart?: () => void; // Called when seeking starts
  onSeekEnd?: () => void; // Called when seeking ends
  disabled?: boolean;
  trackColor?: string;
  progressColor?: string;
  thumbColor?: string;
}

export function SeekBar({
  progress,
  duration,
  onSeek,
  onSeeking,
  onSeekStart,
  onSeekEnd,
  disabled = false,
  trackColor = '#D1D5DB',
  progressColor = '#007AFF',
  thumbColor = '#007AFF',
}: SeekBarProps) {
  const [width, setWidth] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPosition, setSeekPosition] = useState(0);
  const containerRef = useRef<View>(null);
  const containerXRef = useRef(0);
  const isSeekingRef = useRef(false);

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    const layoutWidth = event.nativeEvent.layout.width;
    console.log('SeekBar layout width:', layoutWidth);
    setWidth(layoutWidth);
    
    // Measure container position
    containerRef.current?.measureInWindow((x) => {
      console.log('SeekBar container X:', x);
      containerXRef.current = x;
    });
  }, []);

  const calculatePositionFromX = useCallback((pageX: number): number => {
    if (width <= 0 || duration <= 0) return 0;
    const x = pageX - containerXRef.current;
    const clampedX = Math.max(0, Math.min(x, width));
    const percentage = clampedX / width;
    return percentage * duration;
  }, [width, duration]);

  const handleTouchStart = useCallback((pageX: number) => {
    console.log('SeekBar touch start, pageX:', pageX, 'width:', width, 'disabled:', disabled);
    if (disabled || width <= 0) {
      console.log('SeekBar touch blocked - disabled:', disabled, 'width:', width);
      return;
    }
    
    // Calculate position immediately using stored container X
    const position = calculatePositionFromX(pageX);
    console.log('SeekBar calculated position:', position);
    isSeekingRef.current = true;
    setIsSeeking(true);
    setSeekPosition(position);
    onSeekStart?.();
    onSeeking?.(position);
    
    // Also re-measure for accuracy
    containerRef.current?.measureInWindow((x) => {
      if (x !== containerXRef.current) {
        containerXRef.current = x;
      }
    });
  }, [disabled, width, calculatePositionFromX, onSeekStart, onSeeking]);

  const handleTouchMove = useCallback((pageX: number) => {
    if (disabled || !isSeekingRef.current || width <= 0) return;
    const position = calculatePositionFromX(pageX);
    console.log('SeekBar move, position:', position);
    setSeekPosition(position);
    onSeeking?.(position);
  }, [disabled, width, calculatePositionFromX, onSeeking]);

  const handleTouchEnd = useCallback((pageX: number) => {
    console.log('SeekBar touch end, pageX:', pageX);
    if (disabled || width <= 0) return;
    const position = calculatePositionFromX(pageX);
    console.log('SeekBar final position:', position, '- calling onSeek');
    setSeekPosition(position);
    onSeek(position);
    isSeekingRef.current = false;
    setIsSeeking(false);
    onSeekEnd?.();
  }, [disabled, width, calculatePositionFromX, onSeek, onSeekEnd]);

  const displayProgress = isSeeking ? seekPosition : progress;
  const progressPercentage = duration > 0 ? Math.min((displayProgress / duration) * 100, 100) : 0;

  return (
    <View
      ref={containerRef}
      style={styles.container}
      onLayout={handleLayout}
      onStartShouldSetResponder={() => {
        console.log('onStartShouldSetResponder called, disabled:', disabled);
        return !disabled;
      }}
      onMoveShouldSetResponder={() => !disabled}
      onResponderGrant={(evt) => {
        console.log('onResponderGrant called');
        handleTouchStart(evt.nativeEvent.pageX);
      }}
      onResponderMove={(evt) => {
        handleTouchMove(evt.nativeEvent.pageX);
      }}
      onResponderRelease={(evt) => {
        console.log('onResponderRelease called');
        handleTouchEnd(evt.nativeEvent.pageX);
      }}
      onResponderTerminate={() => {
        console.log('onResponderTerminate called');
        isSeekingRef.current = false;
        setIsSeeking(false);
        onSeekEnd?.();
      }}
    >
      {/* Track background */}
      <View style={[styles.track, { backgroundColor: trackColor }]}>
        {/* Progress fill */}
        <View
          style={[
            styles.progress,
            {
              backgroundColor: progressColor,
              width: `${progressPercentage}%`,
            },
          ]}
        />
      </View>
      
      {/* Thumb */}
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: thumbColor,
            left: `${progressPercentage}%`,
            marginLeft: -8,
          },
        ]}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progress: {
    height: '100%',
    borderRadius: 3,
  },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    top: '50%',
    marginTop: -10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 4,
  },
});
