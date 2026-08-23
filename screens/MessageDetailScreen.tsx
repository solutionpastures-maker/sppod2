import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, Image, TouchableOpacity, StyleSheet, ActivityIndicator, Share } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList, SeriesTabParamList } from '../types/navigation';
import { Play, Share2, MessageSquare, BookOpen } from 'lucide-react-native';
import { colors } from '../constants/theme';
import { ScreenHeader } from '../components/ScreenHeader';
import { getEpisodeById } from '../services/seriesService';
import { getLocalDownload, hydrateEpisode } from '../services/downloadsService';
import { DownloadControl } from '../components/DownloadControl';
import { Episode } from '../types/models';
import { useComments } from '../hooks/useComments';

type MessageDetailScreenNavigationProp = NativeStackNavigationProp<HomeTabParamList | SeriesTabParamList, 'MessageDetail'>;
type MessageDetailScreenRouteProp = {
  key: string;
  name: 'MessageDetail';
  params: { messageId: string };
};

export function MessageDetailScreen() {
  const navigation = useNavigation<MessageDetailScreenNavigationProp>();
  const route = useRoute<MessageDetailScreenRouteProp>();
  const { messageId } = route.params; // This is actually the episode ID
  const [activeTab, setActiveTab] = useState('about');
  const [episode, setEpisode] = useState<Episode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: comments = [], isLoading: commentsLoading } = useComments(messageId);
  const previewComments = comments.slice(0, 3);

  useEffect(() => {
    loadEpisode();
  }, [messageId]);

  const loadEpisode = async () => {
    try {
      setIsLoading(true);
      setError(null);
      try {
        const episodeData = await getEpisodeById(messageId);
        if (episodeData) {
          setEpisode(episodeData);
          return;
        }
      } catch (err) {
        console.error('Error loading episode:', err);
      }

      const local = await getLocalDownload(messageId);
      if (local?.episode) {
        setEpisode(hydrateEpisode(local.episode));
        return;
      }
      setError('Episode not found');
    } catch (err: any) {
      console.error('Error loading episode:', err);
      setError(err.message || 'Failed to load episode');
    } finally {
      setIsLoading(false);
    }
  };

  const calculateTotalDuration = (): string => {
    if (!episode || !episode.parts || episode.parts.length === 0) return '0 min';
    const totalSeconds = episode.parts.reduce((sum, part) => sum + (part.duration || 0), 0);
    const minutes = Math.floor(totalSeconds / 60);
    return `${minutes} min`;
  };

  const formatDate = (date: Date | string): string => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const tabs = ['About', 'Chapters', 'Comments'];

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Loading..." onPressBack={() => navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading episode...</Text>
        </View>
      </View>
    );
  }

  if (error || !episode) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Error" onPressBack={() => navigation.goBack()} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || 'Episode not found'}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadEpisode}
            activeOpacity={0.7}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ScreenHeader
        title="Message"
        onPressBack={() => navigation.goBack()}
        right={(
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.shareButton}
              onPress={() => Share.share({
                message: `${episode.title} – ${episode.speaker}\nListen on Solution Pastures Podcast`,
                title: episode.title,
              })}>
              <Share2 size={20} color={colors.text.primary} />
            </TouchableOpacity>
          </View>
        )}
      />

      {/* Artwork */}
      <View style={styles.artworkContainer}>
        {episode.imageUrl ? (
          <Image
            source={{ uri: episode.imageUrl }}
            style={styles.artwork}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.artworkPlaceholder}>
            <BookOpen size={48} color="#9ca3af" />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.infoContainer}>
        <Text style={styles.title}>{episode.title}</Text>
        <Text style={styles.preacher}>{episode.speaker}</Text>
        <Text style={styles.meta}>
          {formatDate(episode.publishedAt)} • {calculateTotalDuration()}
        </Text>
      </View>

      {/* Play Button */}
      <View style={styles.playButtonContainer}>
        <TouchableOpacity
          style={styles.playButton}
          onPress={() => navigation.navigate('Player', { messageId })}>
          <Play size={20} color="#fff" />
          <Text style={styles.playButtonText}>Play Message</Text>
        </TouchableOpacity>
        <View style={styles.downloadWrap}>
          <DownloadControl episode={episode} />
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsContainer}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab}
            onPress={() => setActiveTab(tab.toLowerCase())}
            style={[styles.tab, activeTab === tab.toLowerCase() && styles.activeTab]}>
            <Text style={[styles.tabText, activeTab === tab.toLowerCase() && styles.activeTabText]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {activeTab === 'about' && (
          <View>
            {episode.description ? (
              <Text style={styles.descriptionText}>{episode.description}</Text>
            ) : (
              <Text style={styles.descriptionText}>No description available.</Text>
            )}
            {episode.parts && episode.parts.length > 0 && (
              <View style={styles.partsContainer}>
                <Text style={styles.partsTitle}>Audio Parts ({episode.parts.length})</Text>
                {episode.parts.map((part, idx) => (
                  <View key={idx} style={styles.partCard}>
                    <Text style={styles.partTitle}>{part.title || `Part ${idx + 1}`}</Text>
                    <Text style={styles.partDuration}>
                      {Math.floor(part.duration / 60)}:{(part.duration % 60).toString().padStart(2, '0')}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {activeTab === 'chapters' && (
          <View style={styles.chaptersContainer}>
            {episode.chapters && episode.chapters.length > 0 ? (
              episode.chapters.map((chapter, idx) => (
                <View key={idx} style={styles.chapterCard}>
                  <Text style={styles.chapterTime}>
                    {Math.floor(chapter.start / 60)}:{(chapter.start % 60).toString().padStart(2, '0')}
                  </Text>
                  <Text style={styles.chapterTitle}>{chapter.title}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.noChaptersText}>No chapters available for this episode.</Text>
            )}
          </View>
        )}

        {activeTab === 'comments' && (
          <View style={styles.commentsContainer}>
            <View style={styles.commentsHeader}>
              <Text style={styles.commentsCount}>
                Comments{comments.length > 0 ? ` (${comments.length})` : ''}
              </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Comments', { messageId })}
                style={styles.viewAllButton}>
                <MessageSquare size={16} color="#007AFF" />
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            {commentsLoading ? (
              <ActivityIndicator size="small" color={colors.primary[500]} style={{ marginTop: 12 }} />
            ) : previewComments.length === 0 ? (
              <Text style={styles.commentsPlaceholder}>
                No comments yet. Be the first to share your thoughts!
              </Text>
            ) : (
              previewComments.map((comment) => {
                const name = comment.userProfile?.name || 'Anonymous';
                return (
                  <View key={comment.id} style={styles.commentPreview}>
                    <Text style={styles.commentAuthor}>{name}</Text>
                    <Text style={styles.commentPreviewText} numberOfLines={3}>
                      {comment.text}
                    </Text>
                  </View>
                );
              })
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerIconButton: {
    padding: 4,
  },
  shareButton: {
    padding: 4,
  },
  artworkContainer: {
    marginHorizontal: 24,
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  artwork: {
    width: '100%',
    aspectRatio: 1,
  },
  infoContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  preacher: {
    fontSize: 15,
    color: '#666',
    marginBottom: 4,
  },
  meta: {
    fontSize: 13,
    color: '#999',
  },
  playButtonContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brown,
    paddingVertical: 16,
    borderRadius: 30,
    gap: 8,
  },
  playButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: colors.cream,
  },
  downloadWrap: {
    marginTop: 12,
  },
  tabsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[200],
    gap: 24,
  },
  tab: {
    paddingBottom: 12,
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: colors.gold,
  },
  tabText: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.text.tertiary,
  },
  activeTabText: {
    color: colors.gold,
  },
  tabContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  descriptionText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#1A1A1A',
  },
  scriptureContainer: {
    gap: 16,
  },
  scriptureCard: {
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D4E8FF',
  },
  scriptureReference: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    marginBottom: 8,
  },
  scriptureText: {
    fontSize: 15,
    fontStyle: 'italic',
    lineHeight: 24,
    color: '#1A1A1A',
  },
  commentsContainer: {
    gap: 16,
  },
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commentsCount: {
    fontSize: 14,
    color: '#666',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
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
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  artworkPlaceholder: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  partsContainer: {
    marginTop: 24,
  },
  partsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  partCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  partTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#1A1A1A',
    flex: 1,
  },
  partDuration: {
    fontSize: 14,
    color: '#666',
    marginLeft: 12,
  },
  chaptersContainer: {
    gap: 12,
  },
  chapterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#D4E8FF',
  },
  chapterTime: {
    fontSize: 14,
    fontWeight: '600',
    color: '#007AFF',
    width: 60,
  },
  chapterTitle: {
    fontSize: 15,
    color: '#1A1A1A',
    flex: 1,
  },
  noChaptersText: {
    fontSize: 15,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: 24,
  },
  commentsPlaceholder: {
    fontSize: 15,
    color: '#666',
    fontStyle: 'italic',
    marginTop: 12,
  },
  commentPreview: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 4,
  },
  commentPreviewText: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
  },
});
