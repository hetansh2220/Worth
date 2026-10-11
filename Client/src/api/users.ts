import { apiFetch } from "@/lib/api-client";

export type PublicUser = { id: string; username: string; displayName: string; xConnected: boolean | null; xUsername: string | null; avatar: string; bio: string; createdAt: string };
export type User = PublicUser & { privyUserId: string; walletAddress: string; token?: string | null; updatedAt?: string };
type UserResponse = { success: true; user: User };
type UsersResponse = { success: true; users: PublicUser[]; nextCursor: string | null };

export type CreateUserInput = { username: string; displayName: string; bio: string; avatar: File };
export type UpdateUserInput = { username?: string; displayName?: string; bio?: string; avatar?: string };

export const usersApi = {
  getMe: (token: string) => apiFetch<UserResponse>("/users/me", {}, token).then((result) => result.user),
  getUsers: (token?: string, cursor?: string) => apiFetch<UsersResponse>(`/users?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, {}, token),
  getByUsername: (username: string) => apiFetch<{ success: true; user: PublicUser }>(`/users/${encodeURIComponent(username)}`).then((result) => result.user),
  create: (input: CreateUserInput, token: string) => {
    const form = new FormData();
    form.append("username", input.username);
    form.append("displayName", input.displayName);
    form.append("bio", input.bio);
    form.append("avatar", input.avatar);
    return apiFetch<UserResponse>("/users", { method: "POST", body: form }, token).then((result) => result.user);
  },
  update: (input: UpdateUserInput, token: string) => apiFetch<UserResponse>("/users/me", { method: "PATCH", body: JSON.stringify(input) }, token).then((result) => result.user),
  syncWallet: (walletAddress: string, token: string) => apiFetch<UserResponse>("/users/me/wallet", { method: "PATCH", body: JSON.stringify({ walletAddress }) }, token).then((result) => result.user),
};
