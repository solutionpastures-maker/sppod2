import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { signOut, updateUserProfile } from '../services/authService';
import { User, Mail, LogOut, Settings, Bell, Download, ChevronRight } from 'lucide-react-native';
import { colors } from '../constants/theme';
import { Button } from '../components/ui/Button';
import type { ProfileTabParamList } from '../types/navigation';

type ProfileScreenNavigationProp = NativeStackNavigationProp<ProfileTabParamList, 'ProfileMain'>;

export function ProfileScreen() {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const insets = useSafeAreaInsets();
  const { user, userProfile, refreshProfile } = useAuth();
  const [name, setName] = useState(userProfile?.name || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    userProfile?.prefs?.notifications ?? true
  );
  const [downloadQuality, setDownloadQuality] = useState<'low' | 'medium' | 'high'>(
    userProfile?.prefs?.downloadQuality || 'medium'
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (userProfile) {
      setName(userProfile.name);
      setNotificationsEnabled(userProfile.prefs?.notifications ?? true);
      setDownloadQuality(userProfile.prefs?.downloadQuality || 'medium');
    }
  }, [userProfile]);

  const handleSave = async () => {
    if (!user || !userProfile) return;

    setSaving(true);
    try {
      await updateUserProfile(user.uid, {
        name: name.trim(),
        prefs: {
          notifications: notificationsEnabled,
          downloadQuality,
        },
      });
      await refreshProfile();
      Alert.alert('Success', 'Profile updated successfully');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to sign out');
            }
          },
        },
      ]
    );
  };

  // Guest mode - show sign in prompt
  if (!user) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>
        <View style={styles.guestContainer}>
          <User size={64} color={colors.text.tertiary} />
          <Text style={styles.guestTitle}>Sign In to Your Account</Text>
          <Text style={styles.guestSubtitle}>
            Sign in to sync listening history and join the conversation. You can still save sermons offline without an account.
          </Text>
          <Button style={styles.signInButton} onPress={() => navigation.navigate('Login')}>
            Sign In
          </Button>
          <Button variant="outline" style={styles.signUpButton} onPress={() => navigation.navigate('Signup')}>
            Create Account
          </Button>
          <TouchableOpacity
            style={styles.guestDownloads}
            onPress={() => navigation.navigate('Downloads')}
            activeOpacity={0.7}
          >
            <Download size={18} color={colors.primary[600]} />
            <Text style={styles.guestDownloadsText}>Offline downloads</Text>
            <ChevronRight size={18} color={colors.gray[500]} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  if (!userProfile) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile</Text>
      </View>

      {/* User Info Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <User size={20} color={colors.gray[600]} />
          <Text style={styles.sectionTitle}>Account Information</Text>
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.text.tertiary}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Email</Text>
          <View style={styles.emailContainer}>
            <Mail size={16} color={colors.gray[600]} style={styles.emailIcon} />
            <Text style={styles.emailText}>{user.email}</Text>
          </View>
          <Text style={styles.emailHint}>Email cannot be changed</Text>
        </View>
      </View>

      {/* Preferences Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Settings size={20} color={colors.gray[600]} />
          <Text style={styles.sectionTitle}>Preferences</Text>
        </View>

        <View style={styles.preferenceRow}>
          <View style={styles.preferenceInfo}>
            <Bell size={16} color={colors.gray[600]} style={styles.preferenceIcon} />
            <View>
              <Text style={styles.preferenceLabel}>Push Notifications</Text>
              <Text style={styles.preferenceHint}>
                Receive notifications for new episodes and events
              </Text>
            </View>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: colors.gray[200], true: colors.primary[500] }}
            thumbColor="#fff"
          />
        </View>

        <TouchableOpacity
          style={styles.preferenceRow}
          onPress={() => navigation.navigate('Downloads')}
          activeOpacity={0.7}>
          <View style={styles.preferenceInfo}>
            <Download size={16} color={colors.gray[600]} style={styles.preferenceIcon} />
            <View>
              <Text style={styles.preferenceLabel}>My Downloads</Text>
              <Text style={styles.preferenceHint}>
                Manage offline episodes
              </Text>
            </View>
          </View>
          <ChevronRight size={20} color={colors.gray[600]} />
        </TouchableOpacity>

        <View style={styles.preferenceRow}>
          <View style={styles.preferenceInfo}>
            <Download size={16} color={colors.gray[600]} style={styles.preferenceIcon} />
            <View>
              <Text style={styles.preferenceLabel}>Download Quality</Text>
              <Text style={styles.preferenceHint}>
                Quality for offline downloads
              </Text>
            </View>
          </View>
          <View style={styles.qualityButtons}>
            {(['low', 'medium', 'high'] as const).map((quality) => (
              <TouchableOpacity
                key={quality}
                style={[
                  styles.qualityButton,
                  downloadQuality === quality && styles.qualityButtonActive,
                ]}
                onPress={() => setDownloadQuality(quality)}>
                <Text
                  style={[
                    styles.qualityButtonText,
                    downloadQuality === quality && styles.qualityButtonTextActive,
                  ]}>
                  {quality.charAt(0).toUpperCase() + quality.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Save Button */}
      <Button loading={saving} onPress={handleSave} disabled={saving} style={styles.saveButton}>
        Save Changes
      </Button>

      {/* Sign Out Button */}
      <Button variant="destructive" onPress={handleSignOut} style={styles.signOutButton}>
        <LogOut size={20} color={colors.error} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.secondary,
  },
  content: {
    padding: 24,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    marginBottom: 32,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.text.primary,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.gray[600],
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text.primary,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  emailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.secondary,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  emailIcon: {
    marginRight: 8,
  },
  emailText: {
    fontSize: 16,
    color: colors.text.primary,
    flex: 1,
  },
  emailHint: {
    fontSize: 12,
    color: colors.text.tertiary,
    marginTop: 4,
  },
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  preferenceInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    marginRight: 16,
  },
  preferenceIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  preferenceLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.text.primary,
    marginBottom: 4,
  },
  preferenceHint: {
    fontSize: 14,
    color: colors.gray[600],
    lineHeight: 20,
  },
  qualityButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  qualityButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.gray[200],
    backgroundColor: colors.background.secondary,
  },
  qualityButtonActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  qualityButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.gray[600],
  },
  qualityButtonTextActive: {
    color: '#fff',
  },
  saveButton: {
    backgroundColor: colors.primary[500],
    borderRadius: 12,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    gap: 8,
  },
  signOutText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.error,
  },
  guestContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 60,
  },
  guestTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text.primary,
    marginTop: 24,
    marginBottom: 12,
    textAlign: 'center',
  },
  guestSubtitle: {
    fontSize: 16,
    color: colors.gray[600],
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  signInButton: {
    backgroundColor: colors.primary[500],
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  signUpButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  guestDownloads: {
    marginTop: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guestDownloadsText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary[600],
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.gray[600],
  },
});

