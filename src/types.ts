export type UiLanguage = 'si' | 'en';
export type DraftLanguage = 'en' | 'si';
export type ActiveView = 'compose' | 'history' | 'guide';

export type SupportTopicId =
  | 'technical'
  | 'verification'
  | 'lost_stolen'
  | 'account_recovery'
  | 'backup_restore'
  | 'general';

export type DevicePlatform = 'Android' | 'iPhone (iOS)' | 'WhatsApp Web' | 'Windows / Mac Desktop';

export interface ComposerFormState {
  topicId: SupportTopicId;
  draftLanguage: DraftLanguage;
  fullName: string;
  countryCode: string;
  phoneNumber: string;
  platform: DevicePlatform;
  appVersion: string;
  deviceModel: string;
  issueDetails: string;
  recipientEmail: string;
}

export interface SavedDraft {
  id: string;
  createdAt: number;
  topicId: SupportTopicId;
  draftLanguage: DraftLanguage;
  fullName: string;
  fullPhone: string;
  platform: DevicePlatform;
  recipientEmail: string;
  subject: string;
  body: string;
  formSnapshot: ComposerFormState;
}
