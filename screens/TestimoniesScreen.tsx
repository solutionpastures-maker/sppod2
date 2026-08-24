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
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpiritualTabParamList } from '../types/navigation';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../contexts/AuthContext';
import { useCreateTestimony, useTestimonies } from '../hooks/useTestimonies';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';

type Nav = NativeStackNavigationProp<SpiritualTabParamList, 'Testimonies'>;

export function TestimoniesScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const { data: testimonies = [] } = useTestimonies();
  const create = useCreateTestimony();
  const [story, setStory] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [composing, setComposing] = useState(false);

  const submit = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to share a testimony.');
      return;
    }
    if (story.trim().length < 20) {
      Alert.alert('A little more', 'Please share a bit more of the story (at least a couple of sentences).');
      return;
    }
    try {
      await create.mutateAsync({ story: story.trim(), isAnonymous });
      setStory('');
      setComposing(false);
      Alert.alert('Thank you', 'Your testimony is on the wall for the church family.');
    } catch (error) {
      Alert.alert('Could not share', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Testimonies" onPressBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.lead}>God is still writing stories in this house. Read others, or share yours.</Text>

        {composing ? (
          <View style={styles.compose}>
            <TextInput
              style={styles.input}
              placeholder="What has the Lord done?"
              placeholderTextColor={colors.text.tertiary}
              value={story}
              onChangeText={setStory}
              multiline
              maxLength={4000}
            />
            <TouchableOpacity style={styles.checkRow} onPress={() => setIsAnonymous((v) => !v)}>
              <View style={[styles.checkbox, isAnonymous && styles.checkboxOn]} />
              <Text style={styles.checkLabel}>Share without my name</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sendBtn, create.isPending && styles.disabled]}
              onPress={submit}
              disabled={create.isPending}
            >
              <Text style={styles.sendText}>{create.isPending ? 'Sharing…' : 'Share testimony'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setComposing(false)}>
              <Text style={styles.cancel}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.shareCta} onPress={() => setComposing(true)}>
            <Text style={styles.shareCtaText}>Share a testimony</Text>
          </TouchableOpacity>
        )}

        {testimonies.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.card, shadows.sm]}
            onPress={() => navigation.navigate('TestimonyDetail', { testimonyId: item.id })}
          >
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.excerpt} numberOfLines={4}>
              {item.excerpt || item.story}
            </Text>
            <Text style={styles.readMore}>Read & comment</Text>
          </TouchableOpacity>
        ))}
        {testimonies.length === 0 ? (
          <Text style={styles.empty}>No testimonies yet. Share the first one.</Text>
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
  shareCta: {
    backgroundColor: colors.brown,
    borderRadius: borderRadius.full,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  shareCtaText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.cream },
  compose: { marginBottom: spacing.lg },
  input: {
    minHeight: 140,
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
    marginTop: 14,
    backgroundColor: colors.brown,
    borderRadius: borderRadius.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  sendText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.cream },
  disabled: { opacity: 0.5 },
  cancel: {
    marginTop: 10,
    textAlign: 'center',
    fontFamily: fonts.sansMedium,
    color: colors.text.tertiary,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 16,
    marginBottom: 12,
  },
  name: { fontFamily: fonts.serif, fontSize: 18, color: colors.text.primary },
  excerpt: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
    marginTop: 8,
  },
  readMore: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.gold, marginTop: 10 },
  empty: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingVertical: 24,
  },
});
