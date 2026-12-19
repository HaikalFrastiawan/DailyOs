// src/services/api.ts
import { Platform } from 'react-native';

// IPv4 Address Wi-Fi laptop kamu
const LOCAL_IP = '40.20.28.103';

// Jika dijalankan di web browser laptop pakai localhost, jika di HP pakai IP laptop
export const API_BASE_URL =
  Platform.OS === 'web'
    ? 'http://localhost:5001/api'
    : `http://${LOCAL_IP}:5001/api`;

export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `HTTP Error ${response.status}`);
  }

  return response.json();
}