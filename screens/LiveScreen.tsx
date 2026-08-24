import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Alert,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { HomeTabParamList } from '../types/navigation';
import TrackPlayer, { State, usePlaybackState } from 'react-native-track-player';
import { Radio, Play, Pause, Send } from 'lucide-react-native';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../contexts/AuthContext';
import { useCurrentLiveService, useMyLiveQuestions, useSubmitLiveQuestion } from '../hooks/useLive';
import { colors } from '../constants/theme';
import { ErrorState } from '../components/ErrorState';

const LIVE_TRACK_ID = 'live-teaching';

type Nav = NativeStackNavigationProp<HomeTabParamList, 'Live'>;

export function LiveScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const playback = usePlaybackState();
  const { data: service, isLoading, isError, refetch } = useCurrentLiveService();
  const { data: questions = [] } = useMyLiveQuestions(service?.id);
  const submit = useSubmitLiveQuestion();
  const [text, setText] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [starting, setStarting] = useState(false);

  const isPlaying = playback.state === State.Playing;

  const startLive = async () => {
    if (!service) return;
    const streamUrl = service.isLive ? service.hlsUrl : service.recordingUrl;
    if (!streamUrl) {
      Alert.alert(
        service.isLive ? 'Stream not ready' : 'Not live yet',
        service.isLive
          ? 'The church stream URL has not been set yet.'
          : 'Open this screen on Tuesday when teaching starts. We will also notify you from the bell.'
      );
      return;
    }
    setStarting(true);
    try {
      await TrackPlayer.reset();
      await TrackPlayer.add({
        id: LIVE_TRACK_ID,
        url: streamUrl,
        title: service.title,
        artist: service.speaker || 'Fountain Gate Chapel',
        isLiveStream: Boolean(service.isLive),
      });
      await TrackPlayer.play();
    } catch {
      Alert.alert('Could not start live audio', 'Check your connection and try again.');
    } finally {
      setStarting(false);
    }
  };

  const toggle = async () => {
    if (isPlaying) {
      await TrackPlayer.pause();
      return;
    }
    try {
      const track = await TrackPlayer.getActiveTrack();
      if (track?.id === LIVE_TRACK_ID) {
        await TrackPlayer.play();
        return;
      }
    } catch {
      /* start fresh */
    }
    await startLive();
  };

  const sendQuestion = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to send a question to the pastor.');
      return;
    }
    if (text.trim().length < 4) return;
    try {
      await submit.mutateAsync({ text: text.trim(), isAnonymous });
      setText('');
    } catch (error) {
      Alert.alert('Could not send', error instanceof Error ? error.message : 'Try again.');
    }
  };

  if (isError) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Listen Live" onPressBack={() => navigation.goBack()} />
        <ErrorState onRetry={() => refetch()} message="Could not load live teaching." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Listen Live" onPressBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.liveRow}>
            <Radio size={18} color={service?.isLive ? '#dc2626' : colors.text.tertiary} />
            <Text style={[styles.liveLabel, service?.isLive && styles.liveNow]}>
              {service?.isLive ? 'LIVE NOW' : 'TUESDAY TEACHING'}
            </Text>
          </View>
          <Text style={styles.title}>{service?.title || 'Tuesday Teaching'}</Text>
          {service?.speaker ? <Text style={styles.speaker}>{service.speaker}</Text> : null}
          <Text style={styles.body}>
            {service?.description ||
              'If you cannot make it to the sanctuary, listen here and send a question. The pastor will answer on air.'}
          </Text>
          {isLoading ? (
            <ActivityIndicator color={colors.primary[500]} />
          ) : (
            <TouchableOpacity
              style={[styles.listenButton, !service?.isLive && !service?.recordingUrl && styles.listenDisabled]}
              onPress={toggle}
              disabled={(!service?.isLive && !service?.recordingUrl) || starting}>
              {starting ? (
                <ActivityIndicator color="#fff" />
              ) : isPlaying ? (
                <Pause size={20} color="#fff" />
              ) : (
                <Play size={20} color="#fff" />
              )}
              <Text style={styles.listenText}>
                {service?.isLive
                  ? isPlaying
                    ? 'Pause'
                    : 'Listen live'
                  : service?.recordingUrl
                    ? isPlaying
                      ? 'Pause'
                      : 'Play last teaching'
                    : service?.scheduledStart
                      ? `Starts ${service.scheduledStart.toLocaleString('en-US', {
                          weekday: 'long',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}`
                      : 'Not live yet'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionTitle}>Ask a question</Text>
        <TextInput
          style={styles.input}
          placeholder="Type a question for the pastor…"
          placeholderTextColor={colors.text.tertiary}
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
          editable={Boolean(service?.isLive && user)}
        />
        <TouchableOpacity style={styles.checkRow} onPress={() => setIsAnonymous((v) => !v)}>
          <View style={[styles.checkbox, isAnonymous && styles.checkboxOn]} />
          <Text style={styles.checkLabel}>Ask without sharing my name on air</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.sendButton, (submit.isPending || text.trim().length < 4) && styles.listenDisabled]}
          onPress={sendQuestion}
          disabled={submit.isPending || text.trim().length < 4 || !service?.isLive}>
          <Send size={16} color="#fff" />
          <Text style={styles.listenText}>{submit.isPending ? 'Sending…' : 'Send question'}</Text>
        </TouchableOpacity>

        {questions.map((item) => (
          <View key={item.id} style={styles.question}>
            <Text style={styles.qStatus}>{item.status}</Text>
            <Text style={styles.qText}>{item.text}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background.secondary },
  content: { padding: 24, paddingBottom: 120 },
  hero: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  liveLabel: { fontSize: 12, fontWeight: '700', color: colors.text.tertiary },
  liveNow: { color: '#dc2626' },
  title: { fontSize: 24, fontWeight: 'bold', color: colors.text.primary, marginBottom: 6 },
  speaker: { fontSize: 14, color: colors.primary[500], marginBottom: 8 },
  body: { fontSize: 15, lineHeight: 22, color: colors.gray[600], marginBottom: 16 },
  listenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary[500],
    borderRadius: 999,
    paddingVertical: 12,
  },
  listenDisabled: { opacity: 0.5 },
  listenText: { color: '#fff', fontWeight: '700' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, color: colors.text.primary },
  input: {
    minHeight: 90,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
    color: colors.text.primary,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, marginBottom: 12 },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.gray[400],
  },
  checkboxOn: { backgroundColor: colors.primary[500], borderColor: colors.primary[500] },
  checkLabel: { fontSize: 14, color: colors.text.primary, flex: 1 },
  sendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary[500],
    borderRadius: 12,
    paddingVertical: 12,
    marginBottom: 20,
  },
  question: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 8 },
  qStatus: { fontSize: 11, fontWeight: '700', color: colors.primary[500], textTransform: 'uppercase' },
  qText: { marginTop: 4, color: colors.text.primary },
});
