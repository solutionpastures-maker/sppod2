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
  SeriesDetail: { seriesId: string };
  AnnouncementDetail: { announcementId: string };
};

export type ExploreTabParamList = {
  ExploreMain: undefined;
  SeriesMain: undefined;
  SeriesDetail: { seriesId: string };
  MessageDetail: { messageId: string };
  Player: { messageId?: string };
  Comments: { messageId: string };
  AnnouncementDetail: { announcementId: string };
  Search: undefined;
};

/** @deprecated Use ExploreTabParamList */
export type SeriesTabParamList = ExploreTabParamList;

export type SpiritualTabParamList = {
  SpiritualMain: undefined;
  DevotionalMain: undefined;
  DevotionalDetail: { devotionalId: string };
  PrayerRequests: undefined;
  PrayerLineMain: undefined;
  Testimonies: undefined;
  TestimonyDetail: { testimonyId: string };
};

/** @deprecated Use SpiritualTabParamList */
export type DevotionalTabParamList = SpiritualTabParamList;

export type PrayerTabParamList = {
  PrayerLineMain: undefined;
};

export type ProfileTabParamList = {
  ProfileMain: undefined;
  Downloads: undefined;
  Notifications: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
};

export type BottomTabParamList = {
  HomeTab: undefined;
  ExploreTab: undefined;
  SpiritualTab: undefined;
  ProfileTab: undefined;
  /** legacy aliases kept for deep links during transition */
  SeriesTab?: undefined;
  MessagesTab?: undefined;
  PrayerTab?: undefined;
  DevotionalTab?: undefined;
};
