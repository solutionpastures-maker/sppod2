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
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { SpiritualTabParamList } from '../types/navigation';
import { ScreenHeader } from '../components/ScreenHeader';
import { useAuth } from '../contexts/AuthContext';
import {
  useCreateTestimonyComment,
  useTestimonyById,
  useTestimonyComments,
} from '../hooks/useTestimonies';
import { colors, fonts, spacing, borderRadius } from '../constants/theme';

type Route = RouteProp<SpiritualTabParamList, 'TestimonyDetail'>;

export function TestimonyDetailScreen() {
  const navigation = useNavigation();
  const { testimonyId } = useRoute<Route>().params;
  const { user } = useAuth();
  const { data: testimony } = useTestimonyById(testimonyId);
  const { data: comments = [] } = useTestimonyComments(testimonyId);
  const create = useCreateTestimonyComment(testimonyId);
  const [text, setText] = useState('');

  const send = async () => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to comment.');
      return;
    }
    if (text.trim().length < 2) return;
    try {
      await create.mutateAsync(text.trim());
      setText('');
    } catch (error) {
      Alert.alert('Could not comment', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <ScreenHeader title="Testimony" onPressBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.name}>{testimony?.name || 'Testimony'}</Text>
        <Text style={styles.story}>{testimony?.story}</Text>

        <Text style={styles.section}>Comments</Text>
        {comments.map((item) => (
          <View key={item.id} style={styles.comment}>
            <Text style={styles.commentName}>{item.userProfile?.name || 'Member'}</Text>
            <Text style={styles.commentText}>{item.text}</Text>
          </View>
        ))}
        {comments.length === 0 ? <Text style={styles.empty}>Be the first to leave a word of encouragement.</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="Leave a comment…"
          placeholderTextColor={colors.text.tertiary}
          value={text}
          onChangeText={setText}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, (create.isPending || text.trim().length < 2) && styles.disabled]}
          onPress={send}
          disabled={create.isPending || text.trim().length < 2}
        >
          <Text style={styles.sendText}>{create.isPending ? 'Posting…' : 'Post comment'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  content: { padding: spacing.lg, paddingBottom: 120 },
  name: { fontFamily: fonts.serif, fontSize: 26, color: colors.text.primary },
  story: {
    fontFamily: fonts.sans,
    fontSize: 16,
    color: colors.text.primary,
    lineHeight: 24,
    marginTop: 12,
  },
  section: {
    fontFamily: fonts.serif,
    fontSize: 20,
    color: colors.text.primary,
    marginTop: spacing.xl,
    marginBottom: 12,
  },
  comment: {
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 12,
    marginBottom: 8,
  },
  commentName: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.gold },
  commentText: { fontFamily: fonts.sans, fontSize: 14, color: colors.text.primary, marginTop: 4 },
  empty: { fontFamily: fonts.sans, fontSize: 13, color: colors.text.tertiary, marginBottom: 12 },
  input: {
    minHeight: 80,
    backgroundColor: '#fff',
    borderRadius: borderRadius.lg,
    padding: 12,
    textAlignVertical: 'top',
    fontFamily: fonts.sans,
    color: colors.text.primary,
    marginTop: 8,
  },
  sendBtn: {
    marginTop: 12,
    backgroundColor: colors.brown,
    borderRadius: borderRadius.full,
    paddingVertical: 12,
    alignItems: 'center',
  },
  sendText: { fontFamily: fonts.sansSemiBold, color: colors.cream },
  disabled: { opacity: 0.5 },
});
