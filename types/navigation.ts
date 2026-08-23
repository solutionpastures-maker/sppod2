export type RootStackParamList = {
  Home: undefined;
  Series: { seriesId: string };
  MessageDetail: { messageId: string };
  Player: { messageId?: string };
  Comments: { messageId: string };
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type HomeTabParamList = {
  HomeMain: undefined;
  Search: undefined;
  MessageDetail: { messageId: string };
  Player: { messageId?: string };
  Comments: { messageId: string };
  Live: undefined;
};

export type SeriesTabParamList = {
  SeriesMain: undefined;
  SeriesDetail: { seriesId: string };
  MessageDetail: { messageId: string };
  Player: { messageId?: string };
  Comments: { messageId: string };
};

export type DevotionalTabParamList = {
  DevotionalMain: undefined;
  DevotionalDetail: { devotionalId: string };
};

export type PrayerTabParamList = {
  PrayerLineMain: undefined;
};

export type ProfileTabParamList = {
  ProfileMain: undefined;
  Downloads: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type BottomTabParamList = {
  HomeTab: undefined;
  SeriesTab: undefined;
  MessagesTab: undefined;
  PrayerTab: undefined;
  DevotionalTab: undefined;
  ProfileTab: undefined;
};
