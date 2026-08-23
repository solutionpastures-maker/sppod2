import TrackPlayer, { Capability, Event } from 'react-native-track-player';

let isPlayerSetup = false;

// This service will be used to initialize and manage the track player
export const setupTrackPlayer = async () => {
  // Prevent re-initialization
  if (isPlayerSetup) {
    console.log('TrackPlayer already initialized, skipping setup');
    return;
  }

  try {
    await TrackPlayer.setupPlayer();
    isPlayerSetup = true;
    console.log('TrackPlayer initialized successfully');
  } catch (error: any) {
    // If already initialized, just log and continue
    if (error.message?.includes('already been initialized')) {
      console.log('TrackPlayer was already initialized');
      isPlayerSetup = true;
    } else {
      console.error('TrackPlayer setup error:', error);
      throw error;
    }
  }

  await TrackPlayer.updateOptions({
    capabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
      Capability.SeekTo,
      Capability.Stop,
    ],
    compactCapabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
    ],
    notificationCapabilities: [
      Capability.Play,
      Capability.Pause,
      Capability.SkipToNext,
      Capability.SkipToPrevious,
    ],
  });
};

// Register the playback service listeners
export const playbackService = async () => {
  TrackPlayer.addEventListener(Event.RemotePlay, () => TrackPlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => TrackPlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => TrackPlayer.stop());
  TrackPlayer.addEventListener(Event.RemoteNext, () => TrackPlayer.skipToNext());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => TrackPlayer.skipToPrevious());
  TrackPlayer.addEventListener(Event.RemoteSeek, (event) => TrackPlayer.seekTo(event.position));
};

// Ensure the service is registered with React Native Track Player
TrackPlayer.registerPlaybackService(() => playbackService);
