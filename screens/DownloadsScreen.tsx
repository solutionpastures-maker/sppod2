import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  getLocalDownloads,
  getLocalDownloadSize,
  deleteLocalDownload,
  LocalDownload,
} from '../services/downloadsService';
import { Download, Trash2, Play, HardDrive } from 'lucide-react-native';
import { colors } from '../constants/theme';
import { EmptyState } from '../components/EmptyState';

type DownloadsScreenNavigationProp = NativeStackNavigationProp<any>;

export function DownloadsScreen() {
  const navigation = useNavigation<DownloadsScreenNavigationProp>();
  const [downloads, setDownloads] = useState<LocalDownload[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalSize, setTotalSize] = useState(0);

  const loadDownloads = useCallback(async () => {
    try {
      setLoading(true);
      const [list, total] = await Promise.all([getLocalDownloads(), getLocalDownloadSize()]);
      setDownloads(list);
      setTotalSize(total);
    } catch (error) {
      console.error('Error loading downloads:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDownloads();
    }, [loadDownloads])
  );

  const handleDelete = (item: LocalDownload) => {
    Alert.alert('Remove download', 'This message will no longer be available offline.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLocalDownload(item.episodeId);
            await loadDownloads();
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to remove download');
          }
        },
      },
    ]);
  };

  const formatFileSize = (bytes: number): string => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Downloads" onPressBack={() => navigation.canGoBack() && navigation.goBack()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Downloads"
        onPressBack={() => navigation.canGoBack() && navigation.goBack()}
        right={
          totalSize > 0 ? (
            <View style={styles.storageInfo}>
              <HardDrive size={16} color={colors.gray[600]} />
              <Text style={styles.storageText}>{formatFileSize(totalSize)}</Text>
            </View>
          ) : undefined
        }
      />

      {downloads.length === 0 ? (
        <EmptyState
          icon={<Download size={64} color={colors.text.tertiary} />}
          title="Nothing saved yet"
          subtitle="Download a message from its page to listen without a connection."
        />
      ) : (
        <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
          {downloads.map((item) => {
            const episode = item.episode;
            return (
              <View key={item.episodeId} style={styles.downloadCard}>
                <View style={styles.downloadInfo}>
                  <Text style={styles.episodeTitle} numberOfLines={1}>
                    {episode?.title || 'Message'}
                  </Text>
                  <Text style={styles.episodeDetails}>
                    Offline · {formatFileSize(item.fileSizeBytes || 0)}
                    {item.parts.length > 1 ? ` · ${item.parts.length} parts` : ''}
                  </Text>
                  <Text style={styles.downloadDate}>
                    Saved {new Date(item.downloadedAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={styles.playButton}
                    onPress={() =>
                      navigation.navigate('HomeTab', {
                        screen: 'Player',
                        params: { messageId: item.episodeId },
                      })
                    }
                  >
                    <Play size={20} color={colors.primary[500]} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.deleteButton} onPress={() => handleDelete(item)}>
                    <Trash2 size={20} color={colors.error} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  storageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  storageText: {
    fontSize: 14,
    color: colors.gray[600],
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 24,
  },
  downloadCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  downloadInfo: {
    flex: 1,
  },
  episodeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  episodeDetails: {
    fontSize: 13,
    color: colors.gray[600],
    marginBottom: 4,
  },
  downloadDate: {
    fontSize: 12,
    color: '#9ca3af',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  playButton: {
    padding: 8,
  },
  deleteButton: {
    padding: 8,
  },
});
