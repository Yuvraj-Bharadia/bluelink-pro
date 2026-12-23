// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AddCalendarEntryInput {
  title: string;
  startsAt: string;
  endsAt: string;
  customerName?: string;
  location?: string;
}
export interface AddCalendarEntryOutput {
  id: string;
  kind: string;
  title: string;
  startsAt: string;
  endsAt: string;
  customerName: string | null;
  location: string | null;
  removable: boolean;
}
export function addCalendarEntry(input: AddCalendarEntryInput): Promise<AddCalendarEntryOutput> {
  return api.post<AddCalendarEntryOutput>(`/api/public/work/calendar`, input);
}

export interface AddDayOffInput {
  date: string;
}
export interface AddDayOffOutput {
  hours: {
    id: string;
    day: number;
    start: string;
    end: string;
  }[];
  daysOff: {
    id: string;
    date: string;
  }[];
}
export function addDayOff(input: AddDayOffInput): Promise<AddDayOffOutput> {
  return api.post<AddDayOffOutput>(`/api/public/work/days-off`, input);
}

export interface AddProviderAreaInput {
  name: string;
  radiusKm?: number;
}
export interface AddProviderAreaOutput {
  services: {
    id: string;
    name: string;
    group: string | null;
    selected: boolean;
  }[];
  areas: {
    id: string;
    name: string;
    radiusKm: number;
  }[];
}
export function addProviderArea(input: AddProviderAreaInput): Promise<AddProviderAreaOutput> {
  return api.post<AddProviderAreaOutput>(`/api/public/work/services`, input);
}

export interface AddWorkingHoursInput {
  day: number;
  start: string;
  end: string;
}
export interface AddWorkingHoursOutput {
  hours: {
    id: string;
    day: number;
    start: string;
    end: string;
  }[];
  daysOff: {
    id: string;
    date: string;
  }[];
}
export function addWorkingHours(input: AddWorkingHoursInput): Promise<AddWorkingHoursOutput> {
  return api.post<AddWorkingHoursOutput>(`/api/public/work/hours`, input);
}

export interface AdvanceJobInput {
  id: string;
}
export interface AdvanceJobOutput {
  status: string;
  statusLabel: string;
  nextAction: string | null;
}
export function advanceJob(input: AdvanceJobInput): Promise<AdvanceJobOutput> {
  const { id, ...rest } = input;
  return api.post<AdvanceJobOutput>(`/api/public/work/jobs/${encodeURIComponent(String(id))}/advance`, rest);
}

export interface AskAssistantInput {
  query: string;
}
export interface AskAssistantOutput {
  summary: string;
  services: {
    id: string;
    slug: string;
    name: string;
  }[];
  area: {
    slug: string;
    name: string;
  } | null;
  providerType: string | null;
  verifiedOnly: boolean;
  languageName: string | null;
}
export function askAssistant(input: AskAssistantInput): Promise<AskAssistantOutput> {
  return api.post<AskAssistantOutput>(`/api/public/assistant`, input);
}

export interface CancelGuestRequestInput {
  token: string;
}
export interface CancelGuestRequestOutput {
  cancelled: boolean;
}
export function cancelGuestRequest(input: CancelGuestRequestInput): Promise<CancelGuestRequestOutput> {
  const { token, ...rest } = input;
  return api.delete<CancelGuestRequestOutput>(`/api/public/guest-requests/${encodeURIComponent(String(token))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface CancelRequestInput {
  id: string;
}
export interface CancelRequestOutput {
  cancelled: boolean;
}
export function cancelRequest(input: CancelRequestInput): Promise<CancelRequestOutput> {
  const { id, ...rest } = input;
  return api.post<CancelRequestOutput>(`/api/public/requests/${encodeURIComponent(String(id))}/cancel`, rest);
}

export interface ClaimGuestRequestsInput {
  /**
   * @minItems 1
   * @maxItems 20
   */
  tokens: string[];
}
export interface ClaimGuestRequestsOutput {
  claimed: number;
}
export function claimGuestRequests(input: ClaimGuestRequestsInput): Promise<ClaimGuestRequestsOutput> {
  return api.post<ClaimGuestRequestsOutput>(`/api/public/guest-requests/claim`, input);
}

export interface ConfirmCompanyEmailCodeInput {
  code: string;
}
export interface ConfirmCompanyEmailCodeOutput {
  confirmed: boolean;
}
export function confirmCompanyEmailCode(input: ConfirmCompanyEmailCodeInput): Promise<ConfirmCompanyEmailCodeOutput> {
  return api.post<ConfirmCompanyEmailCodeOutput>(`/api/public/work/company-email/confirm`, input);
}

export interface CreateGuestRequestInput {
  providerId: string;
  serviceId?: string;
  startsAt: string;
  endsAt: string;
  whatsapp: string;
  area: string;
  addressDetail?: string;
  note?: string;
  name: string;
}
export interface CreateGuestRequestOutput {
  token: string;
}
export function createGuestRequest(input: CreateGuestRequestInput): Promise<CreateGuestRequestOutput> {
  return api.post<CreateGuestRequestOutput>(`/api/public/guest-requests`, input);
}

export interface CreateRequestInput {
  providerId: string;
  serviceId?: string;
  startsAt: string;
  endsAt: string;
  whatsapp: string;
  area: string;
  addressDetail?: string;
  note?: string;
}
export interface CreateRequestOutput {
  id: string;
  status: string;
}
export function createRequest(input: CreateRequestInput): Promise<CreateRequestOutput> {
  return api.post<CreateRequestOutput>(`/api/public/requests`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}

export interface GetAccountOutput {
  name: string | null;
  email: string | null;
  phone: string | null;
  accountType: string | null;
}
export function getAccount(): Promise<GetAccountOutput> {
  return api.get<GetAccountOutput>(`/api/public/account`);
}

export interface GetFavoriteInput {
  id: string;
}
export interface GetFavoriteOutput {
  saved: boolean;
}
export function getFavorite(input: GetFavoriteInput): Promise<GetFavoriteOutput> {
  const { id, ...rest } = input;
  return api.get<GetFavoriteOutput>(`/api/public/favorites/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetGuestRequestInput {
  token: string;
}
export interface GetGuestRequestOutput {
  id: string;
  providerId: string;
  providerName: string;
  serviceLabel: string | null;
  startsAt: string;
  endsAt: string;
  location: string | null;
  status: string;
  bookingStatus: string | null;
  canReview: boolean;
  claimed: boolean;
}
export function getGuestRequest(input: GetGuestRequestInput): Promise<GetGuestRequestOutput> {
  const { token, ...rest } = input;
  return api.get<GetGuestRequestOutput>(`/api/public/guest-requests/${encodeURIComponent(String(token))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProviderInput {
  id: string;
}
export interface GetProviderOutput {
  id: string;
  name: string;
  companyName: string | null;
  providerType: string;
  avatarUrl: string | null;
  hourlyRate: number | null;
  ratingAvg: number | null;
  ratingCount: number;
  verified: boolean;
  bio: string | null;
  dailyRate: number | null;
  yearsExperience: number | null;
  languages: string[];
  requiresApproval: boolean;
  services: string[];
  bookable: {
    id: string;
    name: string;
  }[];
  areas: string[];
  reviews: {
    id: string;
    rating: number;
    comment: string | null;
    reply: string | null;
    createdAt: string;
  }[];
}
export function getProvider(input: GetProviderInput): Promise<GetProviderOutput> {
  const { id, ...rest } = input;
  return api.get<GetProviderOutput>(`/api/public/providers/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetProviderProfileOutput {
  description: string;
  hourlyRate: number | null;
  yearsExperience: number;
  requiresApproval: boolean;
  listed: boolean;
  pendingRequests: number;
  activeJobs: number;
  name: string;
  providerType: string;
  companyName: string | null;
  dailyRate: number | null;
  languages: string[];
  whatsapp: string | null;
  whatsappPublic: boolean;
  verification: string;
}
export function getProviderProfile(): Promise<GetProviderProfileOutput> {
  return api.get<GetProviderProfileOutput>(`/api/public/work/profile`);
}

export interface GetProviderServicesOutput {
  services: {
    id: string;
    name: string;
    group: string | null;
    selected: boolean;
  }[];
  areas: {
    id: string;
    name: string;
    radiusKm: number;
  }[];
}
export function getProviderServices(): Promise<GetProviderServicesOutput> {
  return api.get<GetProviderServicesOutput>(`/api/public/work/services`);
}

export interface GetReferralsOutput {
  code: string;
  link: string;
  shareText: string;
  raffleEntries: number;
  referrals: {
    name: string;
    joinedAt: string;
    status: string;
  }[];
}
export function getReferrals(): Promise<GetReferralsOutput> {
  return api.get<GetReferralsOutput>(`/api/public/referrals`);
}

export interface GetTutorialInput {
  lang: string;
}
export interface GetTutorialOutput {
  lang: string;
  rtl: boolean;
  languages: {
    code: string;
    label: string;
  }[];
  labels: {
    title: string;
    next: string;
    back: string;
    done: string;
    listen: string;
    stop: string;
    language: string;
    close: string;
    audioError: string;
  };
  steps: {
    id: string;
    target: string;
    screen: string;
    text: string;
  }[];
}
export function getTutorial(input: GetTutorialInput): Promise<GetTutorialOutput> {
  return api.get<GetTutorialOutput>(`/api/public/tutorial` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetTutorialAudioInput {
  step: string;
  lang: string;
}
export interface GetTutorialAudioOutput {
  url: string;
}
export function getTutorialAudio(input: GetTutorialAudioInput): Promise<GetTutorialAudioOutput> {
  return api.get<GetTutorialAudioOutput>(`/api/public/tutorial/audio` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetWorkingHoursOutput {
  hours: {
    id: string;
    day: number;
    start: string;
    end: string;
  }[];
  daysOff: {
    id: string;
    date: string;
  }[];
}
export function getWorkingHours(): Promise<GetWorkingHoursOutput> {
  return api.get<GetWorkingHoursOutput>(`/api/public/work/hours`);
}

export interface ListAreasOutput {
  areas: {
    name: string;
    emirate: string;
  }[];
}
export function listAreas(): Promise<ListAreasOutput> {
  return api.get<ListAreasOutput>(`/api/public/areas`);
}

export interface ListCalendarInput {
  from: string;
  to: string;
}
export interface ListCalendarOutput {
  entries: {
    id: string;
    kind: string;
    title: string;
    startsAt: string;
    endsAt: string;
    customerName: string | null;
    location: string | null;
    removable: boolean;
  }[];
}
export function listCalendar(input: ListCalendarInput): Promise<ListCalendarOutput> {
  return api.get<ListCalendarOutput>(`/api/public/work/calendar` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListConversationsOutput {
  conversations: {
    id: string;
    otherName: string;
    lastMessage: string | null;
    lastAt: string;
  }[];
}
export function listConversations(): Promise<ListConversationsOutput> {
  return api.get<ListConversationsOutput>(`/api/public/conversations`);
}

export interface ListFavoritesOutput {
  providers: {
    id: string;
    name: string;
    companyName: string | null;
    providerType: string;
    avatarUrl: string | null;
    areaName: string | null;
    hourlyRate: number | null;
    ratingAvg: number | null;
    ratingCount: number;
    verified: boolean;
  }[];
}
export function listFavorites(): Promise<ListFavoritesOutput> {
  return api.get<ListFavoritesOutput>(`/api/public/favorites`);
}

export interface ListIncomingRequestsOutput {
  requests: {
    id: string;
    clientName: string;
    clientNote: string;
    serviceLabel: string | null;
    startsAt: string;
    endsAt: string;
    location: string | null;
    message: string | null;
    chatUrl: string | null;
  }[];
}
export function listIncomingRequests(): Promise<ListIncomingRequestsOutput> {
  return api.get<ListIncomingRequestsOutput>(`/api/public/work/requests`);
}

export interface ListMessagesInput {
  id: string;
}
export interface ListMessagesOutput {
  otherName: string;
  messages: {
    id: string;
    mine: boolean;
    text: string;
    sentAt: string;
  }[];
}
export function listMessages(input: ListMessagesInput): Promise<ListMessagesOutput> {
  const { id, ...rest } = input;
  return api.get<ListMessagesOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListMyRequestsInput {
  offset?: number;
}
export interface ListMyRequestsOutput {
  requests: {
    id: string;
    providerId: string;
    providerName: string;
    serviceLabel: string | null;
    startsAt: string;
    endsAt: string;
    location: string | null;
    status: string;
    bookingStatus: string | null;
    canReview: boolean;
  }[];
  nextOffset: number | null;
}
export function listMyRequests(input: ListMyRequestsInput = {}): Promise<ListMyRequestsOutput> {
  return api.get<ListMyRequestsOutput>(`/api/public/requests` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListNotificationsOutput {
  notifications: {
    id: string;
    title: string;
    body: string | null;
    read: boolean;
    createdAt: string;
  }[];
  unread: number;
}
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
}

export interface ListProviderDocumentsOutput {
  verification: string;
  documents: {
    id: string;
    type: string;
    typeLabel: string;
    status: string;
    statusLabel: string;
    notes: string | null;
    createdAt: string;
  }[];
}
export function listProviderDocuments(): Promise<ListProviderDocumentsOutput> {
  return api.get<ListProviderDocumentsOutput>(`/api/public/work/documents`);
}

export interface ListProviderJobsOutput {
  upcoming: {
    id: string;
    clientName: string;
    serviceLabel: string | null;
    startsAt: string;
    endsAt: string;
    location: string | null;
    status: string;
    statusLabel: string;
    nextAction: string | null;
    chatUrl: string | null;
    canRateClient: boolean;
  }[];
  finished: {
    id: string;
    clientName: string;
    serviceLabel: string | null;
    startsAt: string;
    endsAt: string;
    location: string | null;
    status: string;
    statusLabel: string;
    nextAction: string | null;
    chatUrl: string | null;
    canRateClient: boolean;
  }[];
}
export function listProviderJobs(): Promise<ListProviderJobsOutput> {
  return api.get<ListProviderJobsOutput>(`/api/public/work/jobs`);
}

export interface ListProviderReviewsOutput {
  reviews: {
    id: string;
    clientName: string;
    rating: number;
    comment: string | null;
    reply: string | null;
    createdAt: string;
  }[];
}
export function listProviderReviews(): Promise<ListProviderReviewsOutput> {
  return api.get<ListProviderReviewsOutput>(`/api/public/work/reviews`);
}

export interface ListServicesOutput {
  services: {
    id: string;
    slug: string;
    name: string;
  }[];
}
export function listServices(): Promise<ListServicesOutput> {
  return api.get<ListServicesOutput>(`/api/public/services`);
}

export interface MarkNotificationsReadOutput {
  unread: number;
}
export function markNotificationsRead(): Promise<MarkNotificationsReadOutput> {
  return api.post<MarkNotificationsReadOutput>(`/api/public/notifications`);
}

export interface RateJobClientInput {
  id: string;
  overall: number;
  punctuality: number;
  instructions: number;
  respect: number;
  comment?: string;
}
export interface RateJobClientOutput {
  saved: boolean;
}
export function rateJobClient(input: RateJobClientInput): Promise<RateJobClientOutput> {
  const { id, ...rest } = input;
  return api.post<RateJobClientOutput>(`/api/public/work/jobs/${encodeURIComponent(String(id))}/rate`, rest);
}

export interface RemoveCalendarEntryInput {
  id: string;
}
export interface RemoveCalendarEntryOutput {
  removed: boolean;
}
export function removeCalendarEntry(input: RemoveCalendarEntryInput): Promise<RemoveCalendarEntryOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveCalendarEntryOutput>(`/api/public/work/calendar/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RemoveDayOffInput {
  id: string;
}
export interface RemoveDayOffOutput {
  removed: boolean;
}
export function removeDayOff(input: RemoveDayOffInput): Promise<RemoveDayOffOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveDayOffOutput>(`/api/public/work/days-off/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RemoveFavoriteInput {
  id: string;
}
export interface RemoveFavoriteOutput {
  saved: boolean;
}
export function removeFavorite(input: RemoveFavoriteInput): Promise<RemoveFavoriteOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveFavoriteOutput>(`/api/public/favorites/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RemoveProviderAreaInput {
  id: string;
}
export interface RemoveProviderAreaOutput {
  services: {
    id: string;
    name: string;
    group: string | null;
    selected: boolean;
  }[];
  areas: {
    id: string;
    name: string;
    radiusKm: number;
  }[];
}
export function removeProviderArea(input: RemoveProviderAreaInput): Promise<RemoveProviderAreaOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveProviderAreaOutput>(`/api/public/work/areas/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface RemoveWorkingHoursInput {
  id: string;
}
export interface RemoveWorkingHoursOutput {
  removed: boolean;
}
export function removeWorkingHours(input: RemoveWorkingHoursInput): Promise<RemoveWorkingHoursOutput> {
  const { id, ...rest } = input;
  return api.delete<RemoveWorkingHoursOutput>(`/api/public/work/hours/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ReplyToReviewInput {
  id: string;
  reply: string;
}
export interface ReplyToReviewOutput {
  reply: string | null;
}
export function replyToReview(input: ReplyToReviewInput): Promise<ReplyToReviewOutput> {
  const { id, ...rest } = input;
  return api.post<ReplyToReviewOutput>(`/api/public/work/reviews/${encodeURIComponent(String(id))}/reply`, rest);
}

export interface RequestCallInput {
  id: string;
}
export interface RequestCallOutput {
  requested: boolean;
}
export function requestCall(input: RequestCallInput): Promise<RequestCallOutput> {
  const { id, ...rest } = input;
  return api.post<RequestCallOutput>(`/api/public/providers/${encodeURIComponent(String(id))}/call`, rest);
}

export interface RespondToRequestInput {
  id: string;
  accept: boolean;
}
export interface RespondToRequestOutput {
  status: string;
}
export function respondToRequest(input: RespondToRequestInput): Promise<RespondToRequestOutput> {
  const { id, ...rest } = input;
  return api.post<RespondToRequestOutput>(`/api/public/work/requests/${encodeURIComponent(String(id))}/respond`, rest);
}

export interface ReviewProviderInput {
  id: string;
  overall: number;
  cleanliness: number;
  professionalism: number;
  punctuality: number;
  communication: number;
  comment?: string;
}
export interface ReviewProviderOutput {
  reviewed: boolean;
}
export function reviewProvider(input: ReviewProviderInput): Promise<ReviewProviderOutput> {
  const { id, ...rest } = input;
  return api.post<ReviewProviderOutput>(`/api/public/requests/${encodeURIComponent(String(id))}/review`, rest);
}

export interface SaveFavoriteInput {
  id: string;
}
export interface SaveFavoriteOutput {
  saved: boolean;
}
export function saveFavorite(input: SaveFavoriteInput): Promise<SaveFavoriteOutput> {
  const { id, ...rest } = input;
  return api.put<SaveFavoriteOutput>(`/api/public/favorites/${encodeURIComponent(String(id))}`, rest);
}

export interface SearchProvidersInput {
  q?: string;
  serviceId?: string;
  areaSlug?: string;
  providerType?: "company" | "freelancer";
  verifiedOnly?: boolean;
  offset?: number;
}
export interface SearchProvidersOutput {
  providers: {
    id: string;
    name: string;
    companyName: string | null;
    providerType: string;
    avatarUrl: string | null;
    areaName: string | null;
    hourlyRate: number | null;
    ratingAvg: number | null;
    ratingCount: number;
    verified: boolean;
  }[];
  nextOffset: number | null;
}
export function searchProviders(input: SearchProvidersInput = {}): Promise<SearchProvidersOutput> {
  return api.get<SearchProvidersOutput>(`/api/public/providers` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SendCompanyEmailCodeInput {
  email: string;
  companyName: string;
}
export interface SendCompanyEmailCodeOutput {
  sent: boolean;
}
export function sendCompanyEmailCode(input: SendCompanyEmailCodeInput): Promise<SendCompanyEmailCodeOutput> {
  return api.post<SendCompanyEmailCodeOutput>(`/api/public/work/company-email`, input);
}

export interface SendMessageInput {
  id: string;
  text: string;
}
export interface SendMessageOutput {
  id: string;
  mine: boolean;
  text: string;
  sentAt: string;
}
export function sendMessage(input: SendMessageInput): Promise<SendMessageOutput> {
  const { id, ...rest } = input;
  return api.post<SendMessageOutput>(`/api/public/conversations/${encodeURIComponent(String(id))}`, rest);
}

export interface SetProviderServicesInput {
  /**
   * @maxItems 80
   */
  serviceIds: string[];
}
export interface SetProviderServicesOutput {
  services: {
    id: string;
    name: string;
    group: string | null;
    selected: boolean;
  }[];
  areas: {
    id: string;
    name: string;
    radiusKm: number;
  }[];
}
export function setProviderServices(input: SetProviderServicesInput): Promise<SetProviderServicesOutput> {
  return api.put<SetProviderServicesOutput>(`/api/public/work/services`, input);
}

export interface SetUpClientAccountInput {
  phone: string;
  hasEmail: boolean;
  accountType?: "client" | "worker";
  referralCode?: string;
}
export interface SetUpClientAccountOutput {
  accountType: string;
}
export function setUpClientAccount(input: SetUpClientAccountInput): Promise<SetUpClientAccountOutput> {
  return api.post<SetUpClientAccountOutput>(`/api/public/account`, input);
}

export interface StartConversationInput {
  providerId: string;
}
export interface StartConversationOutput {
  id: string;
}
export function startConversation(input: StartConversationInput): Promise<StartConversationOutput> {
  return api.post<StartConversationOutput>(`/api/public/conversations`, input);
}

export interface TranscribeVoiceInput {
  audio: string;
  format: "audio/mp4" | "audio/webm" | "audio/wav";
}
export interface TranscribeVoiceOutput {
  text: string;
  languageName: string | null;
}
export function transcribeVoice(input: TranscribeVoiceInput): Promise<TranscribeVoiceOutput> {
  return api.post<TranscribeVoiceOutput>(`/api/public/assistant/voice`, input);
}

export interface UpdateAccountInput {
  name?: string;
  phone?: string;
}
export interface UpdateAccountOutput {
  name: string | null;
  phone: string | null;
}
export function updateAccount(input: UpdateAccountInput = {}): Promise<UpdateAccountOutput> {
  return api.patch<UpdateAccountOutput>(`/api/public/account`, input);
}

export interface UpdateProviderProfileInput {
  description?: string;
  hourlyRate?: number | null;
  yearsExperience?: number;
  requiresApproval?: boolean;
  name?: string;
  dailyRate?: number | null;
  /**
   * @maxItems 12
   */
  languages?: string[];
  whatsapp?: string;
  whatsappPublic?: boolean;
}
export interface UpdateProviderProfileOutput {
  description: string;
  hourlyRate: number | null;
  yearsExperience: number;
  requiresApproval: boolean;
  listed: boolean;
  pendingRequests: number;
  activeJobs: number;
  name: string;
  providerType: string;
  companyName: string | null;
  dailyRate: number | null;
  languages: string[];
  whatsapp: string | null;
  whatsappPublic: boolean;
  verification: string;
}
export function updateProviderProfile(input: UpdateProviderProfileInput = {}): Promise<UpdateProviderProfileOutput> {
  return api.patch<UpdateProviderProfileOutput>(`/api/public/work/profile`, input);
}

export interface UploadProviderDocumentInput {
  type: "id" | "police_clearance" | "certificate" | "license" | "resume";
  fileName: string;
  mimeType: string;
  data: string;
}
export interface UploadProviderDocumentOutput {
  id: string;
  type: string;
  typeLabel: string;
  status: string;
  statusLabel: string;
  notes: string | null;
  createdAt: string;
}
export function uploadProviderDocument(input: UploadProviderDocumentInput): Promise<UploadProviderDocumentOutput> {
  return api.post<UploadProviderDocumentOutput>(`/api/public/work/documents`, input);
}
