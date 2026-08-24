import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { SpiritualTabParamList } from '../types/navigation';
import { Bell, Heart, BookOpen, Radio, Sparkles } from 'lucide-react-native';
import { useDevotionals } from '../hooks/useDevotionals';
import { usePrayerLineConfig, usePrayerRequests } from '../hooks/usePrayerLine';
import { useCurrentLiveService } from '../hooks/useLive';
import { useAuth } from '../contexts/AuthContext';
import { colors, fonts, spacing, borderRadius, shadows } from '../constants/theme';
import { BrandHeader } from '../components/BrandHeader';
import { FadeInUp } from '../components/FadeInUp';
import { ErrorState } from '../components/ErrorState';
import { SkeletonPlaceholder } from '../components/SkeletonPlaceholder';

type Nav = NativeStackNavigationProp<SpiritualTabParamList, 'SpiritualMain'>;
type Mode = 'devotion' | 'prayer';

function relativeDay(date: Date) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = Math.round((start.getTime() - d.getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'long' });
}

function formatCountdown(ms: number) {
  if (ms <= 0) return 'Live now';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `Starts in ${h}h ${m}m`;
  return `Starts in ${m}m`;
}

function timeAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function SpiritualLifeScreen() {
  const navigation = useNavigation<Nav>();
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>('devotion');
  const [now, setNow] = useState(Date.now());
  const [refreshing, setRefreshing] = useState(false);

  const { data: devotionals = [], isLoading: loadingDev, isError: errDev, refetch: refetchDev } = useDevotionals();
  const { data: prayerConfig, refetch: refetchPrayer } = usePrayerLineConfig();
  const { data: requests = [], refetch: refetchRequests } = usePrayerRequests();
  const { data: liveService } = useCurrentLiveService();

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const today = useMemo(() => {
    if (!devotionals.length) return null;
    return [...devotionals].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    )[0];
  }, [devotionals]);

  const recent = useMemo(
    () => devotionals.filter((d) => d.id !== today?.id).slice(0, 4),
    [devotionals, today]
  );

  const sessionMs = prayerConfig?.sessionStartsAt
    ? new Date(prayerConfig.sessionStartsAt).getTime() - now
    : null;

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refetchDev(), refetchPrayer(), refetchRequests()]);
    setRefreshing(false);
  };

  if (errDev) {
    return (
      <View style={styles.container}>
        <BrandHeader showMenu />
        <ErrorState onRetry={onRefresh} message="Could not load Spiritual Life." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <BrandHeader showMenu />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
      >
        <Text style={styles.title}>Spiritual Life</Text>
        <Text style={styles.subtitle}>A quiet space for reflection and connection.</Text>

        <View style={styles.shortcuts}>
          <TouchableOpacity
            style={styles.shortcut}
            onPress={() => navigation.getParent()?.navigate('HomeTab', { screen: 'Live' })}
          >
            <Radio size={18} color={liveService?.isLive ? colors.live : colors.gold} />
            <Text style={styles.shortcutLabel}>{liveService?.isLive ? 'Live now' : 'Tuesday teaching'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('PrayerRequests')}>
            <Heart size={18} color={colors.gold} />
            <Text style={styles.shortcutLabel}>Prayer requests</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shortcut} onPress={() => navigation.navigate('Testimonies')}>
            <Sparkles size={18} color={colors.gold} />
            <Text style={styles.shortcutLabel}>Testimonies</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.segment}>
          <TouchableOpacity
            style={[styles.segBtn, mode === 'devotion' && styles.segActive]}
            onPress={() => setMode('devotion')}
          >
            <Text style={[styles.segText, mode === 'devotion' && styles.segTextActive]}>Daily Devotion</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, mode === 'prayer' && styles.segActive]}
            onPress={() => setMode('prayer')}
          >
            <Text style={[styles.segText, mode === 'prayer' && styles.segTextActive]}>Prayer Line</Text>
          </TouchableOpacity>
        </View>

        {loadingDev ? (
          <View style={{ paddingHorizontal: spacing.lg, gap: 12 }}>
            <SkeletonPlaceholder height={280} borderRadius={borderRadius.xl} />
            <SkeletonPlaceholder height={72} borderRadius={borderRadius.lg} />
          </View>
        ) : mode === 'devotion' ? (
          <>
            {today ? (
              <FadeInUp>
                <View style={[styles.featureCard, shadows.md]}>
                  <View style={styles.featureHero}>
                    {today.imageUrl ? (
                      <Image source={{ uri: today.imageUrl }} style={StyleSheet.absoluteFillObject as any} />
                    ) : (
                      <LinearGradient colors={['#6B5344', '#2C2416']} style={StyleSheet.absoluteFillObject} />
                    )}
                    <LinearGradient colors={['rgba(26,24,20,0.2)', 'rgba(26,24,20,0.75)']} style={styles.featureOverlay}>
                      <Text style={styles.featureKicker}>TODAY&apos;S REFLECTION</Text>
                      <Text style={styles.featureQuote} numberOfLines={3}>
                        “{today.verse || today.title}”
                      </Text>
                    </LinearGradient>
                  </View>
                  <View style={styles.featureBody}>
                    <Text style={styles.featureExcerpt} numberOfLines={3}>
                      {today.content}
                    </Text>
                    <View style={styles.featureFooter}>
                      <Text style={styles.featureMeta}>
                        {today.author ? `${today.author} · ` : ''}Reflection
                      </Text>
                      <TouchableOpacity
                        style={styles.readBtn}
                        onPress={() => navigation.navigate('DevotionalDetail', { devotionalId: today.id })}
                      >
                        <Text style={styles.readBtnText}>Read & Pray</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </FadeInUp>
            ) : null}

            <Text style={styles.sectionTitle}>Recent Paths</Text>
            {recent.map((d, i) => (
              <FadeInUp key={d.id} index={i}>
                <TouchableOpacity
                  style={[styles.pathRow, shadows.sm]}
                  onPress={() => navigation.navigate('DevotionalDetail', { devotionalId: d.id })}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pathDay}>{relativeDay(new Date(d.publishedAt))}</Text>
                    <Text style={styles.pathTitle}>{d.title}</Text>
                  </View>
                  <View style={styles.pathMeta}>
                    <BookOpen size={14} color={colors.gold} />
                    <Text style={styles.pathMetaText}>Read</Text>
                  </View>
                </TouchableOpacity>
              </FadeInUp>
            ))}
          </>
        ) : (
          <>
            {prayerConfig ? (
              <FadeInUp>
                <View style={styles.liveCard}>
                  <Text style={styles.liveKicker}>● LIVE SESSION COMING</Text>
                  <Text style={styles.liveTitle}>{prayerConfig.title || 'Prayer Line'}</Text>
                  <Text style={styles.liveDesc} numberOfLines={2}>
                    {prayerConfig.description || 'Join the community in prayer.'}
                  </Text>
                  <View style={styles.liveFooter}>
                    <Text style={styles.liveCountdown}>
                      {sessionMs != null ? formatCountdown(sessionMs) : 'Check schedule'}
                    </Text>
                    <TouchableOpacity
                      style={styles.bellBtn}
                      onPress={() => navigation.navigate('PrayerLineMain')}
                    >
                      <Bell size={18} color={colors.brown} />
                    </TouchableOpacity>
                  </View>
                </View>
              </FadeInUp>
            ) : null}

            <View style={styles.intentionsHead}>
              <Text style={styles.sectionTitleInline}>Community Intentions</Text>
              <TouchableOpacity onPress={() => navigation.navigate('PrayerRequests')}>
                <Text style={styles.pathMetaText}>Open wall</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.intentionsCard, shadows.sm]}>
              {requests.filter((r) => r.isPublic !== false).slice(0, 4).map((r) => (
                <View key={r.id} style={styles.intentionRow}>
                  <View style={styles.intentionAvatar}>
                    <Heart size={14} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.intentionText} numberOfLines={2}>
                      {r.text}
                    </Text>
                    <Text style={styles.intentionTime}>{timeAgo(new Date(r.createdAt))}</Text>
                  </View>
                </View>
              ))}
              {user ? (
                <TouchableOpacity
                  style={styles.signInBtn}
                  onPress={() => navigation.navigate('PrayerRequests')}
                >
                  <Text style={styles.signInBtnText}>Send a prayer request</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.signInBtn}
                  onPress={() => navigation.getParent()?.navigate('ProfileTab', { screen: 'Login' })}
                >
                  <Text style={styles.signInBtnText}>Sign In / Register</Text>
                </TouchableOpacity>
              )}
              {requests.filter((r) => r.isPublic !== false).length === 0 ? (
                <Text style={styles.emptyIntentions}>Be the first to share a prayer request.</Text>
              ) : null}
            </View>
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  scroll: { paddingBottom: spacing.xl },
  title: {
    fontFamily: fonts.serif,
    fontSize: 32,
    color: colors.text.primary,
    marginHorizontal: spacing.lg,
  },
  subtitle: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.secondary,
    marginHorizontal: spacing.lg,
    marginTop: 4,
    marginBottom: spacing.md,
  },
  shortcuts: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: 8,
  },
  shortcut: {
    flex: 1,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
  },
  shortcutLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 11,
    color: colors.text.primary,
    textAlign: 'center',
  },
  segment: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.creamDark,
    borderRadius: borderRadius.full,
    padding: 4,
    flexDirection: 'row',
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  segActive: {
    backgroundColor: colors.background.card,
    ...shadows.sm,
  },
  segText: { fontFamily: fonts.sansMedium, fontSize: 13, color: colors.text.tertiary },
  segTextActive: { color: colors.text.primary },
  featureCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  featureHero: { height: 180 },
  featureOverlay: { flex: 1, justifyContent: 'flex-end', padding: spacing.md },
  featureKicker: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1.2,
    color: colors.goldSoft,
    marginBottom: 8,
  },
  featureQuote: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.cream,
    lineHeight: 28,
  },
  featureBody: { padding: spacing.md },
  featureExcerpt: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: colors.text.secondary,
    lineHeight: 21,
  },
  featureFooter: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featureMeta: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary, flex: 1 },
  readBtn: {
    backgroundColor: colors.gold,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.full,
  },
  readBtnText: { fontFamily: fonts.sansSemiBold, fontSize: 13, color: colors.cream },
  sectionTitle: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text.primary,
    marginHorizontal: spacing.lg,
    marginBottom: 12,
  },
  sectionTitleInline: {
    fontFamily: fonts.serif,
    fontSize: 22,
    color: colors.text.primary,
  },
  pathRow: {
    marginHorizontal: spacing.lg,
    marginBottom: 10,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pathDay: { fontFamily: fonts.sans, fontSize: 12, color: colors.text.tertiary },
  pathTitle: { fontFamily: fonts.serif, fontSize: 17, color: colors.text.primary, marginTop: 2 },
  pathMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pathMetaText: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.gold },
  liveCard: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    backgroundColor: colors.brown,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  liveKicker: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.goldSoft,
    marginBottom: 10,
  },
  liveTitle: { fontFamily: fonts.serifBold, fontSize: 26, color: colors.cream },
  liveDesc: {
    fontFamily: fonts.sans,
    fontSize: 14,
    color: 'rgba(245,240,233,0.75)',
    marginTop: 8,
    lineHeight: 20,
  },
  liveFooter: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveCountdown: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.goldSoft },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intentionsHead: {
    marginHorizontal: spacing.lg,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intentionsCard: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
  },
  intentionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.gray[200],
  },
  intentionAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.creamDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intentionText: { fontFamily: fonts.sans, fontSize: 14, color: colors.text.primary, lineHeight: 20 },
  intentionTime: { fontFamily: fonts.sans, fontSize: 11, color: colors.text.tertiary, marginTop: 4 },
  signInBtn: {
    marginTop: 12,
    backgroundColor: colors.brown,
    borderRadius: borderRadius.full,
    paddingVertical: 14,
    alignItems: 'center',
  },
  signInBtnText: { fontFamily: fonts.sansSemiBold, fontSize: 14, color: colors.cream },
  emptyIntentions: {
    fontFamily: fonts.sans,
    fontSize: 13,
    color: colors.text.tertiary,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
