// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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
}
export function getProviderProfile(): Promise<GetProviderProfileOutput> {
  return api.get<GetProviderProfileOutput>(`/api/public/work/profile`);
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
  }[];
  nextOffset: number | null;
}
export function listMyRequests(input: ListMyRequestsInput = {}): Promise<ListMyRequestsOutput> {
  return api.get<ListMyRequestsOutput>(`/api/public/requests` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface SetUpClientAccountInput {
  phone: string;
  hasEmail: boolean;
}
export interface SetUpClientAccountOutput {
  accountType: string;
}
export function setUpClientAccount(input: SetUpClientAccountInput): Promise<SetUpClientAccountOutput> {
  return api.post<SetUpClientAccountOutput>(`/api/public/account`, input);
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

export interface UpdateProviderProfileInput {
  description?: string;
  hourlyRate?: number | null;
  yearsExperience?: number;
  requiresApproval?: boolean;
}
export interface UpdateProviderProfileOutput {
  description: string;
  hourlyRate: number | null;
  yearsExperience: number;
  requiresApproval: boolean;
  listed: boolean;
  pendingRequests: number;
  activeJobs: number;
}
export function updateProviderProfile(input: UpdateProviderProfileInput = {}): Promise<UpdateProviderProfileOutput> {
  return api.patch<UpdateProviderProfileOutput>(`/api/public/work/profile`, input);
}
