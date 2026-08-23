import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import {
  useCreateDevotionComment,
  useCreateDevotionPrayer,
  useDevotionComments,
  useDevotionPrayers,
} from '../hooks/useDevotionEngagement';
import { colors } from '../constants/theme';

export function DevotionalEngagePanel({ devotionalId }: { devotionalId: string }) {
  const { user } = useAuth();
  const [tab, setTab] = useState<'prayer' | 'comments'>('prayer');
  const [text, setText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const comments = useDevotionComments(devotionalId);
  const prayers = useDevotionPrayers(devotionalId);
  const createComment = useCreateDevotionComment(devotionalId);
  const createPrayer = useCreateDevotionPrayer(devotionalId);

  const items = tab === 'prayer' ? prayers.data || [] : comments.data || [];
  const submitting = createComment.isPending || createPrayer.isPending;

  const submit = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to share on this devotion.');
      return;
    }
    if (text.trim().length < 4) return;
    try {
      if (tab === 'prayer') {
        await createPrayer.mutateAsync({ text: text.trim(), isAnonymous });
      } else {
        await createComment.mutateAsync(text.trim());
      }
      setText('');
    } catch (error) {
      Alert.alert('Could not submit', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, tab === 'prayer' && styles.tabOn]}
          onPress={() => setTab('prayer')}>
          <Text style={[styles.tabText, tab === 'prayer' && styles.tabTextOn]}>Prayer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'comments' && styles.tabOn]}
          onPress={() => setTab('comments')}>
          <Text style={[styles.tabText, tab === 'comments' && styles.tabTextOn]}>Comments</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder={
          tab === 'prayer' ? 'How can we pray with you?' : 'Share a reflection…'
        }
        placeholderTextColor={colors.text.tertiary}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={1000}
      />
      {tab === 'prayer' && (
        <TouchableOpacity style={styles.checkRow} onPress={() => setIsAnonymous((v) => !v)}>
          <View style={[styles.box, isAnonymous && styles.boxOn]} />
          <Text style={styles.checkLabel}>Keep this request anonymous</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.send, (submitting || text.trim().length < 4) && { opacity: 0.5 }]}
        onPress={submit}
        disabled={submitting || text.trim().length < 4}>
        {submitting ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.sendText}>{tab === 'prayer' ? 'Share request' : 'Post comment'}</Text>
        )}
      </TouchableOpacity>

      {items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.name}>{item.authorName}</Text>
          <Text style={styles.body}>{item.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#fff',
  },
  tabOn: { backgroundColor: colors.primary[500] },
  tabText: { fontWeight: '600', color: colors.text.primary },
  tabTextOn: { color: '#fff' },
  input: {
    minHeight: 88,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
    color: colors.text.primary,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  box: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.gray[400],
  },
  boxOn: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  checkLabel: { color: colors.text.secondary, flex: 1 },
  send: {
    marginTop: 12,
    backgroundColor: colors.primary[500],
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  sendText: { color: '#fff', fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8 },
  name: { fontWeight: '700', color: colors.text.primary, marginBottom: 4 },
  body: { color: colors.gray[600], lineHeight: 20 },
});
