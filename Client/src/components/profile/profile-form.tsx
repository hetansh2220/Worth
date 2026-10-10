"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateUser, useCurrentUser, useUpdateUser } from "@/hooks/users";

export function ProfileForm({ mode = "edit" }: { mode?: "edit" | "create" }) {
  const router = useRouter();
  const isCreate = mode === "create";
  const { user } = useCurrentUser();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const fileRef = useRef<HTMLInputElement>(null);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user && !isCreate) {
      setDisplayName(user.displayName);
      setUsername(user.username);
      setBio(user.bio);
      setAvatar(user.avatar);
    }
  }, [isCreate, user]);

  function selectPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Choose an image under 5 MB.");
      return;
    }
    setError("");
    setAvatarFile(file);
    setAvatar(URL.createObjectURL(file));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanBio = bio.trim();
    if (!cleanDisplayName || cleanDisplayName.length > 60) {
      setError("Display name must be between 1 and 60 characters.");
      return;
    }
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setError("Username must be 3–20 letters, numbers, or underscores.");
      return;
    }
    if (!cleanBio || cleanBio.length > 160) {
      setError("Bio must be between 1 and 160 characters.");
      return;
    }
    try {
      if (isCreate) {
        if (!avatarFile) { setError("Profile photo is required."); return; }
        await createUser.mutateAsync({ displayName: cleanDisplayName, username: cleanUsername, bio: cleanBio, avatar: avatarFile });
        router.replace("/dashboard");
      } else {
        await updateUser.mutateAsync({ displayName: cleanDisplayName, username: cleanUsername, bio: cleanBio });
        window.dispatchEvent(new Event("worth:user-updated"));
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save profile.");
    }
  }

  const pending = createUser.isPending || updateUser.isPending;
  return <main className="w-full p-4 pt-8 sm:p-6 sm:pt-12"><div className="mx-auto max-w-3xl space-y-6">
    <header className="space-y-2"><h1 className="text-[32px] font-medium tracking-tight">{isCreate ? "Create profile" : "Edit profile"}</h1><p className="text-sm text-muted-foreground">{isCreate ? "Set up your public profile details." : "Manage your public profile details."}</p></header>
    <Card className="bg-transparent ring-0"><CardContent><form className="space-y-6" onSubmit={submit}>
      <div className="flex flex-col items-center gap-2"><div className="relative"><Avatar className="size-24"><AvatarImage src={avatar} alt="Profile photo" /><AvatarFallback className="text-2xl">{displayName.slice(0, 2).toUpperCase() || "?"}</AvatarFallback></Avatar><Button type="button" size="icon" className="absolute bottom-0 right-0 size-6" onClick={() => fileRef.current?.click()} aria-label="Upload profile photo"><PencilSimpleIcon className="size-3" /></Button></div><input ref={fileRef} type="file" accept="image/*" className="sr-only" onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ""; }} /></div>
      <div className="grid gap-5"><div className="grid gap-2"><label htmlFor="profile-display-name" className="text-sm">Display name</label><Input id="profile-display-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} required maxLength={60} autoComplete="name" /></div><div className="grid gap-2"><label htmlFor="profile-username" className="text-sm">Username</label><Input id="profile-username" value={username} onChange={(event) => setUsername(event.target.value)} required maxLength={20} autoComplete="username" spellCheck={false} /><p className="text-xs text-muted-foreground">worth.fun/{username || "username"}</p></div><div className="grid gap-2"><label htmlFor="profile-bio" className="text-sm">Bio</label><Textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value)} required maxLength={160} className="min-h-24 resize-y" placeholder="Tell people about yourself" /><p className="text-right text-xs text-muted-foreground">{bio.length} / 160</p></div></div>
      <div className="flex justify-end"><Button type="submit" className="h-11 text-base" disabled={pending}>{pending ? "Saving…" : isCreate ? "Create profile" : "Save changes"}</Button></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </form></CardContent></Card>
  </div></main>;
}
