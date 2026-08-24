import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useEventAttendance, useSetEventAttendance } from '../hooks/useNotifications';
import { colors, fonts, borderRadius } from '../constants/theme';

type Props = {
  announcementId: string;
  day?: string;
  compact?: boolean;
};

export function EventAttendButtons({ announcementId, day = 'special', compact }: Props) {
  const { user } = useAuth();
  const { data: status } = useEventAttendance(announcementId, day);
  const setAttendance = useSetEventAttendance();

  const choose = async (next: 'attending' | 'not_attending') => {
    if (!user) {
      Alert.alert('Sign in required', 'Sign in to say if you will attend.');
      return;
    }
    try {
      await setAttendance.mutateAsync({ announcementId, day, status: next });
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Try again.');
    }
  };

  return (
    <View style={[styles.row, compact && styles.rowCompact]}>
      <TouchableOpacity
        style={[styles.btn, styles.yes, status === 'attending' && styles.yesOn]}
        onPress={() => choose('attending')}
        disabled={setAttendance.isPending}
      >
        <Text style={[styles.btnText, status === 'attending' && styles.btnTextOn]}>
          {status === 'attending' ? 'Attending' : 'Attend'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.btn, styles.no, status === 'not_attending' && styles.noOn]}
        onPress={() => choose('not_attending')}
        disabled={setAttendance.isPending}
      >
        <Text style={[styles.btnText, status === 'not_attending' && styles.noTextOn]}>
          {status === 'not_attending' ? 'Not attending' : "Can't attend"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
  rowCompact: { marginTop: 8 },
  btn: {
    flex: 1,
    borderRadius: borderRadius.full,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  yes: { borderColor: colors.success, backgroundColor: '#EEF6F0' },
  yesOn: { backgroundColor: colors.success, borderColor: colors.success },
  no: { borderColor: colors.gray[300], backgroundColor: colors.creamDark },
  noOn: { backgroundColor: colors.gray[700], borderColor: colors.gray[700] },
  btnText: { fontFamily: fonts.sansSemiBold, fontSize: 12, color: colors.brown },
  btnTextOn: { color: '#fff' },
  noTextOn: { color: '#fff' },
});
