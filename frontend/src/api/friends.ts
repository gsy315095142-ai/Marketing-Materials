import { apiFetch } from './client'

/** 好友档案：与 Profile 同构的命理推算字段，外加 id/name/note */
export interface Friend {
  id: number
  name: string
  birth_date: string
  birth_time: string | null
  mbti: string | null
  note: string | null
  lunar: string | null
  zodiac_sign: string | null
  chinese_zodiac: string | null
  five_element: string | null
  nayin: string | null
  day_master: string | null
  birth_time_display: string | null
}

export interface FriendInput {
  name: string
  birth_date: string
  birth_time?: string | null
  mbti?: string | null
  note?: string | null
}

export async function fetchFriends() {
  return apiFetch<Friend[]>('/api/v1/friends')
}

export async function createFriend(body: FriendInput) {
  return apiFetch<Friend>('/api/v1/friends', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function updateFriend(id: number, body: FriendInput) {
  return apiFetch<Friend>(`/api/v1/friends/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export async function deleteFriend(id: number) {
  return apiFetch<{ ok: boolean }>(`/api/v1/friends/${id}`, {
    method: 'DELETE',
  })
}
