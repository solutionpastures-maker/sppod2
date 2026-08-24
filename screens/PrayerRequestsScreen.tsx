import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Heart } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../contexts/AuthContext';
import { useCreatePrayerRequest, usePrayerRequests } from '../hooks/usePrayerLine';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';

function timeAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function PrayerRequestsScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const { data: requests = [], refetch } = usePrayerRequests();
  const createRequest = useCreatePrayerRequest();
  const [text, setText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isPublic, setIsPublic] = useState(true);

  const visible = requests.filter((item) => item.isPublic !== false);

  const submit = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to send a prayer request.');
      return;
    }
    if (text.trim().length < 4) return;
    try {
      await createRequest.mutateAsync({
        text: text.trim(),
        isAnonymous,
        isPublic,
      });
      setText('');
      Alert.alert(
        'Received',
        isPublic
          ? 'Your request is on the prayer wall for others to stand with you.'
          : 'Your private request was received. Only you and the prayer team will see it.'
      );
    } catch (error) {
      Alert.alert('Could not send', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Prayer requests" onPressBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.lead}>
          Send a request any time. Choose whether the church family can read it on the wall.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="How can we pray with you?"
          placeholderTextColor={colors.text.tertiary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={800}
        />

        <TouchableOpacity style={styles.checkRow} onPress={() => setIsPublic((v) => !v)}>
          <View style={[styles.checkbox, isPublic && styles.checkboxOn]} />
          <Text style={styles.checkLabel}>
            Make this public so others can read it and pray with me
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.checkRow} onPress={() => setIsAnonymous((v) => !v)}>
          <View style={[styles.checkbox, isAnonymous && styles.checkboxOn]} />
          <Text style={styles.checkLabel}>Share without my name</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.sendBtn, (createRequest.isPending || text.trim().length < 4) && styles.disabled]}
          onPress={submit}
          disabled={createRequest.isPending || text.trim().length < 4}
        >
          <Text style={styles.sendText}>{createRequest.isPending ? 'Sending…' : 'Send prayer request'}</Text>
        </TouchableOpacity>

        <View style={styles.wallHead}>
          <Text style={styles.wallTitle}>Public prayer wall</Text>
          <TouchableOpacity onPress={() => refetch()}>
            <Text style={styles.refresh}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {visible.map((item) => (
          <View key={item.id} style={[styles.card, shadows.sm]}>
            <View style={styles.avatar}>
              <Heart size={14} color={colors.gold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {item.isAnonymous ? 'Anonymous' : item.userProfile?.name || 'Member'}
              </Text>
              <Text style={styles.body}>{item.text}</Text>
              <Text style={styles.time}>{timeAgo(new Date(item.createdAt))}</Text>
            </View>
          </View>
        ))}
        {visible.length === 0 ? (
          <Text style={styles.empty}>No public requests yet. Be the first to share.</Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  content: { padding: spacing.lg, paddingBottom: 120 },
  lead: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
    marginBottom: spacing.md,
  },
  input: {
    minHeight: 110,
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 14,
    textAlignVertical: 'top',
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.text.primary,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.gray[400],
  },
  checkboxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  checkLabel: { flex: 1, fontFamily: fonts.sans, fontSize: 14, color: colors.text.primary },
  sendBtn: {
    marginTop: 18,
    backgroundColor: colors.brown,
    borderRadius: borderRadius.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  sendText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.cream },
  disabled: { opacity: 0.5 },
  wallHead: {
    marginTop: spacing.xl,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wallTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.text.primary },
  refresh: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.gold },
  card: {
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.gold },
  body: { fontFamily: fonts.sans, fontSize: 14, color: colors.text.primary, marginTop: 4, lineHeight: 20 },
  time: { fontFamily: fonts.sans, fontSize: 11, color: colors.text.tertiary, marginTop: 6 },
  empty: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
