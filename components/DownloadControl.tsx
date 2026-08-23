import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Check, Download, Trash2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { Episode } from '../types/models';
import { colors } from '../constants/theme';
import {
  deleteLocalDownload,
  downloadEpisode,
  getLocalDownload,
  LocalDownload,
  DownloadProgress,
} from '../services/downloadsService';
import { downloadKeys } from '../hooks/useDownloads';
import { useAuth } from '../contexts/AuthContext';

interface DownloadControlProps {
  episode: Episode;
  variant?: 'button' | 'icon';
}

export function DownloadControl({ episode, variant = 'button' }: DownloadControlProps) {
  const queryClient = useQueryClient();
  const { userProfile } = useAuth();
  const [local, setLocal] = useState<LocalDownload | null>(null);
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let mounted = true;
    getLocalDownload(episode.id).then((item) => {
      if (mounted) setLocal(item);
    });
    return () => {
      mounted = false;
    };
  }, [episode.id]);

  const refresh = async () => {
    const item = await getLocalDownload(episode.id);
    setLocal(item);
    queryClient.invalidateQueries({ queryKey: downloadKeys.all });
  };

  const handleDownload = async () => {
    if (!episode.parts?.length) {
      Alert.alert('Unavailable', 'This message has no audio to download.');
      return;
    }
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch {
      /* optional */
    }
    setBusy(true);
    setProgress({ episodeId: episode.id, completedParts: 0, totalParts: episode.parts.length, fraction: 0 });
    try {
      const quality = userProfile?.prefs?.downloadQuality || 'medium';
      const record = await downloadEpisode(episode, quality, setProgress);
      setLocal(record);
      queryClient.invalidateQueries({ queryKey: downloadKeys.all });
    } catch (error: any) {
      Alert.alert('Download failed', error?.message || 'Could not save this message offline.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const handleDelete = () => {
    Alert.alert('Remove download', 'This message will no longer be available offline.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteLocalDownload(episode.id);
            await refresh();
          } catch (error: any) {
            Alert.alert('Error', error?.message || 'Could not remove this download.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const percent = progress ? Math.round(progress.fraction * 100) : 0;

  if (variant === 'icon') {
    return (
      <TouchableOpacity
        onPress={local ? handleDelete : handleDownload}
        disabled={busy}
        style={styles.iconButton}
        accessibilityLabel={local ? 'Remove download' : 'Download for offline'}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.text.primary} />
        ) : local ? (
          <Check size={22} color={colors.success} />
        ) : (
          <Download size={22} color={colors.text.primary} />
        )}
      </TouchableOpacity>
    );
  }

  if (local) {
    return (
      <TouchableOpacity style={styles.savedButton} onPress={handleDelete} disabled={busy} activeOpacity={0.8}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.success} />
        ) : (
          <Check size={18} color={colors.success} />
        )}
        <Text style={styles.savedText}>Saved offline</Text>
        <Trash2 size={16} color={colors.gray[500]} />
      </TouchableOpacity>
    );
  }

  return (
    <View>
      <TouchableOpacity
        style={styles.downloadButton}
        onPress={handleDownload}
        disabled={busy}
        activeOpacity={0.85}
      >
        {busy ? (
          <ActivityIndicator size="small" color={colors.primary[600]} />
        ) : (
          <Download size={18} color={colors.primary[600]} />
        )}
        <Text style={styles.downloadText}>{busy ? `Saving ${percent}%` : 'Download for offline'}</Text>
      </TouchableOpacity>
      {busy ? (
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: {
    padding: 4,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.primary[200],
    paddingVertical: 14,
    borderRadius: 30,
  },
  downloadText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.primary[600],
  },
  savedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingVertical: 14,
    borderRadius: 30,
  },
  savedText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.success,
  },
  track: {
    height: 4,
    backgroundColor: colors.primary[100],
    borderRadius: 99,
    overflow: 'hidden',
    marginTop: 8,
  },
  fill: {
    height: '100%',
    backgroundColor: colors.primary[500],
    borderRadius: 99,
  },
});
