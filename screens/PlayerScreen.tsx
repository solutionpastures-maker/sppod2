import React, { useState, useEffect, useRef } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator, Share } from 'react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList, SeriesTabParamList } from '../types/navigation';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  BookOpen,
  Share2,
} from 'lucide-react-native';
import TrackPlayer, { usePlaybackState, useProgress, State, useTrackPlayerEvents, Event } from 'react-native-track-player';
import { SeekBar } from '../components/SeekBar';
import { getEpisodeById } from '../services/seriesService';
import { Episode } from '../types/models';
import { getPartPlaybackUrl } from '../utils/playbackUtils';
import { getLocalDownload, getLocalPartUrl, hydrateEpisode } from '../services/downloadsService';
import { DownloadControl } from '../components/DownloadControl';
import { savePlaybackPosition, getPlaybackPosition, flushPlaybackPosition } from '../services/playbackPersistence';
import * as Haptics from 'expo-haptics';
import { colors } from '../constants/theme';

type PlayerScreenNavigationProp = NativeStackNavigationProp<HomeTabParamList | SeriesTabParamList, 'Player'>;
type PlayerScreenRouteProp = {
  key: string;
  name: 'Player';
  params?: { messageId?: string };
};

export function PlayerScreen() {
  const navigation = useNavigation<PlayerScreenNavigationProp>();
  const route = useRoute<PlayerScreenRouteProp>();
  const { messageId } = route.params || {}; // This is the episode ID
  const playbackState = usePlaybackState();
  const progress = useProgress();
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [sliderValue, setSliderValue] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const savePositionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (playbackState.state === State.Playing) {
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [playbackState.state]);

  // Update slider value from progress (when not seeking)
  useEffect(() => {
    if (!isSeeking && progress.duration > 0) {
      // Only update if the difference is significant (more than 1 second) to avoid constant updates
      const diff = Math.abs(progress.position - sliderValue);
      if (diff > 1) {
        setSliderValue(progress.position);
      }
    }
  }, [progress.position, progress.duration, isSeeking]);

  // Save playback position periodically
  useEffect(() => {
    if (episode && isPlaying) {
      // Save position every 5 seconds
      savePositionIntervalRef.current = setInterval(async () => {
        try {
          const currentTrack = await TrackPlayer.getActiveTrackIndex();
          if (currentTrack !== null && currentTrack >= 0) {
            await savePlaybackPosition(episode.id, currentTrack, progress.position);
          }
        } catch (error) {
          console.error('Error saving playback position:', error);
        }
      }, 5000);
    }

    return () => {
      if (savePositionIntervalRef.current) {
        clearInterval(savePositionIntervalRef.current);
      }
    };
  }, [episode, isPlaying, progress.position]);

  useTrackPlayerEvents([Event.PlaybackState], async (event) => {
    if (event.state === State.Paused || event.state === State.Stopped) {
      if (episode) {
        try {
          const currentTrack = await TrackPlayer.getActiveTrackIndex();
          if (currentTrack !== null && currentTrack >= 0) {
            await savePlaybackPosition(episode.id, currentTrack, progress.position);
            await flushPlaybackPosition(episode.id, progress.position, progress.duration);
          }
        } catch (error) {
          console.error('Error saving playback position on pause:', error);
        }
      }
    }
  });

  useEffect(() => {
    const initializeAndLoad = async () => {
      if (messageId) {
        await loadEpisodeAndPlay();
      } else {
        // If no messageId, try to get current track info
        // First ensure player is initialized
        try {
          // Check if player is ready by trying to get queue
          await TrackPlayer.getQueue();
          await getCurrentTrackInfo();
        } catch (error: any) {
          // Player not initialized or no tracks
          if (error.message?.includes('not initialized')) {
            console.log('TrackPlayer not initialized yet');
            setIsLoading(false);
            // Optionally navigate back since there's nothing to play
            // navigation.goBack();
          } else {
            await getCurrentTrackInfo();
          }
        }
      }
    };

    initializeAndLoad();
  }, [messageId]); // Only depend on messageId, not episode

  useEffect(() => {
    return () => {
      if (savePositionIntervalRef.current) {
        clearInterval(savePositionIntervalRef.current);
      }
      if (episode) {
        TrackPlayer.getActiveTrackIndex()
          .then((currentTrack) => {
            if (currentTrack !== null && currentTrack >= 0) {
              return TrackPlayer.getPosition().then(async (position) => {
                await savePlaybackPosition(episode.id, currentTrack, position);
                const dur = await TrackPlayer.getDuration();
                await flushPlaybackPosition(episode.id, position, dur);
              });
            }
          })
          .catch((error) => console.error('Error saving final position:', error));
      }
    };
  }, [episode]);

  const loadEpisodeAndPlay = async () => {
    try {
      setIsLoading(true);
      const local = await getLocalDownload(messageId!);
      let episodeData: Episode | null = null;
      try {
        episodeData = await getEpisodeById(messageId!);
      } catch (error) {
        console.error('Error fetching episode:', error);
      }
      if (!episodeData && local?.episode) {
        episodeData = hydrateEpisode(local.episode);
      }
      if (episodeData) {
        setEpisode(episodeData);
        await loadEpisodeAudio(episodeData);
      } else {
        console.error('Episode not found');
      }
    } catch (error) {
      console.error('Error loading episode:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadEpisodeAudio = async (episodeData: Episode) => {
    try {
      setIsLoadingAudio(true);
      
      if (!episodeData.parts || episodeData.parts.length === 0) {
        console.error('No audio parts found for episode');
        setIsLoadingAudio(false);
        return;
      }

      // Ensure player is initialized
      try {
        await TrackPlayer.getQueue();
      } catch (error: any) {
        if (error.message?.includes('not initialized')) {
          // Player not initialized, try to set it up
          const { setupTrackPlayer } = await import('../services/trackPlayerService');
          await setupTrackPlayer();
        } else {
          throw error;
        }
      }

      // Check for saved playback position
      const savedPosition = await getPlaybackPosition(episodeData.id);

      const local = await getLocalDownload(episodeData.id);

      // Convert episode parts to TrackPlayer tracks, preferring files on disk
      const tracks = episodeData.parts.map((part, index) => {
        const streamUrl = getLocalPartUrl(local, index, part) || getPartPlaybackUrl(part);
        if (!streamUrl) {
          throw new Error(`No playable URL for part ${index + 1}`);
        }
        return {
          id: `${episodeData.id}-part-${index}`,
          url: streamUrl,
          title: part.title || `Part ${index + 1}`,
          artist: episodeData.speaker,
          album: episodeData.title,
          duration: part.duration,
          artwork: episodeData.imageUrl || undefined,
        };
      });

      // Reset player and add tracks
      await TrackPlayer.reset();
      await TrackPlayer.add(tracks);
      
      // Restore saved position if available
      if (savedPosition && savedPosition.trackIndex >= 0 && savedPosition.trackIndex < tracks.length) {
        try {
          // Skip to the saved track index
          await TrackPlayer.skip(savedPosition.trackIndex);
          // Wait a bit for the track to load
          await new Promise(resolve => setTimeout(resolve, 500));
          // Seek to the saved position within that track
          if (savedPosition.position > 0) {
            await TrackPlayer.seekTo(savedPosition.position);
            setSliderValue(savedPosition.position);
          }
          // Start playing
          await TrackPlayer.play();
        } catch (error) {
          console.error('Error restoring playback position:', error);
          // If restore fails, just start from beginning
          await TrackPlayer.play();
        }
      } else {
        // Start playing first track
        await TrackPlayer.play();
      }
    } catch (error) {
      console.error('Error loading audio:', error);
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const getCurrentTrackInfo = async () => {
    try {
      // Check if player is initialized by checking if there are tracks in queue
      let queue;
      try {
        queue = await TrackPlayer.getQueue();
      } catch (error: any) {
        if (error.message?.includes('not initialized')) {
          console.log('TrackPlayer not initialized');
          setIsLoading(false);
          return;
        }
        throw error;
      }

      if (queue.length === 0) {
        // No tracks loaded, show error or navigate back
        console.log('No tracks in queue');
        setIsLoading(false);
        return;
      }

      const currentTrack = await TrackPlayer.getActiveTrack();
      if (currentTrack) {
        // Try to extract episode info from track metadata
        // Extract episode ID from track ID (format: episodeId-part-index)
        const episodeId = currentTrack.id?.split('-part-')[0] || '';
        
        // Try to fetch full episode data
        if (episodeId) {
          try {
            const episodeData = await getEpisodeById(episodeId);
            if (episodeData) {
              setEpisode(episodeData);
              setIsLoading(false);
              return;
            }
          } catch (err) {
            console.error('Error fetching episode:', err);
          }
          const local = await getLocalDownload(episodeId);
          if (local?.episode) {
            setEpisode(hydrateEpisode(local.episode));
            setIsLoading(false);
            return;
          }
        }

        // Fallback: use track metadata
        setEpisode({
          id: episodeId,
          seriesId: '',
          title: currentTrack.title || 'Unknown',
          description: '',
          speaker: currentTrack.artist || 'Unknown',
          publishedAt: new Date(),
          parts: [],
          chapters: [],
          imageUrl: currentTrack.artwork || undefined,
        });
      }
      setIsLoading(false);
    } catch (error: any) {
      console.error('Error getting current track:', error);
      setIsLoading(false);
    }
  };

  const handlePlayPause = async () => {
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch (_) {}
    if (playbackState.state === State.Playing) {
      await TrackPlayer.pause();
      setIsPlaying(false);
    } else {
      await TrackPlayer.play();
      setIsPlaying(true);
    }
  };

  const handleSpeedChange = async () => {
    const speeds = [1.0, 1.25, 1.5, 1.75, 2.0];
    const currentIndex = speeds.indexOf(playbackRate);
    const nextIndex = (currentIndex + 1) % speeds.length;
    const newRate = speeds[nextIndex];
    await TrackPlayer.setRate(newRate);
    setPlaybackRate(newRate);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSkipNext = async () => {
    try {
      await TrackPlayer.skipToNext();
    } catch (error) {
      console.error('Error skipping to next:', error);
    }
  };

  const handleSkipPrevious = async () => {
    try {
      await TrackPlayer.skipToPrevious();
    } catch (error) {
      console.error('Error skipping to previous:', error);
    }
  };

  const handleSliderValueChange = (value: number) => {
    // Update slider value while dragging
    if (!isNaN(value) && value >= 0) {
      setSliderValue(value);
    }
  };

  const handleSliderSlidingStart = () => {
    setIsSeeking(true);
  };

  const handleSliderSlidingComplete = async (value: number) => {
    try {
      if (value >= 0) {
        console.log('Seeking to position:', value);
        await TrackPlayer.seekTo(value);
        setSliderValue(value);
        setIsSeeking(false);
        // Save position after seeking
        if (episode) {
          const currentTrack = await TrackPlayer.getActiveTrackIndex();
          if (currentTrack !== null && currentTrack >= 0) {
            await savePlaybackPosition(episode.id, currentTrack, value);
          }
        }
      }
    } catch (error) {
      console.error('Error seeking:', error);
      setIsSeeking(false);
    }
  };


  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader
          title="Loading..."
          onPressBack={() => navigation.goBack()}
          left={<TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}><ChevronDown size={24} color={colors.text.primary} /></TouchableOpacity>}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading episode...</Text>
        </View>
      </View>
    );
  }

  if (!episode) {
    return (
      <View style={styles.container}>
        <ScreenHeader
          title="No Episode"
          onPressBack={() => navigation.goBack()}
          left={<TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}><ChevronDown size={24} color={colors.text.primary} /></TouchableOpacity>}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No episode selected</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Now Playing"
        onPressBack={() => navigation.goBack()}
        left={<TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}><ChevronDown size={24} color={colors.text.primary} /></TouchableOpacity>}
        right={(
          <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={() => episode && Share.share({
                message: `${episode.title} – ${episode.speaker}\nListen on Solution Pastures Podcast`,
                title: episode.title,
              })}
              style={styles.headerIconButton}>
              <Share2 size={22} color={colors.text.primary} />
            </TouchableOpacity>
            <DownloadControl episode={episode} variant="icon" />
          </View>
        )}
      />

      {/* Artwork */}
      <View style={styles.artworkContainer}>
        <View style={styles.artworkWrapper}>
          {episode.imageUrl ? (
            <Image
              source={{ uri: episode.imageUrl }}
              style={styles.artwork}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.artworkPlaceholder}>
              <BookOpen size={48} color={colors.text.tertiary} />
            </View>
          )}
        </View>
      </View>

      {/* Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.messageTitle}>{episode.title}</Text>
        <Text style={styles.preacher}>{episode.speaker}</Text>
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <SeekBar
          progress={sliderValue}
          duration={progress.duration}
          onSeek={handleSliderSlidingComplete}
          onSeeking={handleSliderValueChange}
          onSeekStart={handleSliderSlidingStart}
          onSeekEnd={() => setIsSeeking(false)}
          disabled={isLoadingAudio}
          trackColor={{ false: colors.gray[300], true: colors.primary[500] }}
          progressColor="#007AFF"
          thumbColor="#007AFF"
        />
        <View style={styles.timeContainer}>
          <Text style={styles.timeText}>{formatTime(sliderValue)}</Text>
          <Text style={styles.timeText}>{formatTime(progress.duration)}</Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        {isLoadingAudio && (
          <View style={styles.loadingAudioContainer}>
            <ActivityIndicator size="small" color="#007AFF" />
            <Text style={styles.loadingAudioText}>Loading audio...</Text>
          </View>
        )}
        <View style={styles.mainControls}>
          <TouchableOpacity style={styles.skipButton} onPress={handleSkipPrevious}>
            <SkipBack size={28} color="#007AFF" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.playPauseButton} 
            onPress={handlePlayPause}
            disabled={isLoadingAudio}>
            {isPlaying ? (
              <Pause size={32} color="#fff" />
            ) : (
              <Play size={32} color="#fff" style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.skipButton} onPress={handleSkipNext}>
            <SkipForward size={28} color="#007AFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.secondaryControls}>
          <TouchableOpacity style={styles.secondaryButton}>
            <BookOpen size={18} color="#007AFF" />
            <Text style={styles.secondaryButtonText}>Scripture</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={handleSpeedChange}>
            <Text style={styles.speedText}>{playbackRate}x</Text>
            <Text style={styles.secondaryButtonText}>Speed</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Up Next - Show next part if available */}
      {episode.parts && episode.parts.length > 1 && (
        <View style={styles.upNextContainer}>
          <Text style={styles.upNextLabel}>EPISODE PARTS ({episode.parts.length})</Text>
          {episode.parts.map((part, index) => (
            <View key={index} style={styles.upNextCard}>
              <Text style={styles.upNextTitle}>{part.title || `Part ${index + 1}`}</Text>
              <Text style={styles.upNextInfo}>
                {Math.floor(part.duration / 60)}:{(part.duration % 60).toString().padStart(2, '0')}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.tertiary,
  },
  backButton: {
    padding: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerIconButton: {
    padding: 4,
  },
  artworkContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 24,
  },
  artworkWrapper: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  artwork: {
    width: '100%',
    height: '100%',
  },
  infoContainer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  messageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginBottom: 6,
  },
  preacher: {
    fontSize: 15,
    color: 'colors.gray[600]',
  },
  progressContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    fontSize: 12,
    color: 'colors.gray[600]',
  },
  controlsContainer: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  mainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
    marginBottom: 24,
  },
  skipButton: {
    padding: 8,
  },
  playPauseButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  secondaryControls: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: 25,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    fontSize: 14,
    color: colors.text.primary,
  },
  speedText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
  },
  upNextContainer: {
    paddingHorizontal: 24,
  },
  upNextLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'colors.gray[600]',
    letterSpacing: 1,
    marginBottom: 12,
  },
  upNextCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  upNextTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.text.primary,
  },
  upNextInfo: {
    fontSize: 13,
    color: 'colors.gray[600]',
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'colors.gray[600]',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: 'colors.gray[600]',
  },
  artworkPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingAudioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  loadingAudioText: {
    fontSize: 14,
    color: 'colors.gray[600]',
  },
});
