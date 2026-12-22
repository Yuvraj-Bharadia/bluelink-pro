// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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

export interface SearchProvidersInput {
  q?: string;
  serviceId?: string;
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
