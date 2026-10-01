"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    BadgeCheck,
    Check,
    Clock,
    RefreshCw,
    Save,
    Star,
    Upload,
    User,
} from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useCurrentUser } from "@/hooks/users/use-current-user";
import { useUpdateUser } from "@/hooks/users/use-update-user";
import { PageSpinner } from "@/components/layout/page-spinner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCreatorByUsername } from "@/data/creators";
import { compressAvatarFile } from "@/lib/compress-avatar";

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

const categoryOptions = [
    { value: "AI & Engineering", label: "AI & Engineering" },
    { value: "Design", label: "Design & UX" },
    { value: "Investing", label: "Investing & Venture" },
    { value: "Music", label: "Music & Audio" },
    { value: "Marketing", label: "Growth & Marketing" },
    { value: "Solana", label: "Solana & Web3" },
    { value: "Athletics", label: "Sports & Athletics" },
];

export default function ProfilePage() {
    const router = useRouter();
    const { ready, authenticated } = usePrivy();
    const currentUserQuery = useCurrentUser();
    const updateUserMutation = useUpdateUser();

    const [isEditing, setIsEditing] = useState(false);

    // Profile form state
    const [username, setUsername] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");
    const [category, setCategory] = useState("AI & Engineering");
    const [avatarUrl, setAvatarUrl] = useState("");
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [optimizingAvatar, setOptimizingAvatar] = useState(false);
    const displayedAvatar = avatarPreview || avatarUrl;

    // Feedback states
    const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
    const [statusMessage, setStatusMessage] = useState("");

    // Redirect unauthenticated visitors
    useEffect(() => {
        if (ready && !authenticated) {
            router.replace("/");
        }
    }, [authenticated, ready, router]);

    const currentUser = currentUserQuery.data?.user;
    const savedUsername = currentUser?.username || "";
    const matchedCreator = useMemo(
        () => (savedUsername ? getCreatorByUsername(savedUsername) : undefined),
        [savedUsername],
    );

    // Populate initial data from current user or matched creator
    useEffect(() => {
        if (currentUser) {
            setUsername(currentUser.username || "");
            setDisplayName(matchedCreator?.name || currentUser.username || "");
            setBio(currentUser.bio || matchedCreator?.description || "");
            setAvatarUrl(currentUser.avatar || matchedCreator?.image || "");
            const savedCategory = currentUser.category || matchedCreator?.category;
            if (savedCategory) {
                setCategory(savedCategory);
            }
        }
    }, [currentUser, matchedCreator]);

    useEffect(() => {
        return () => {
            if (avatarPreview.startsWith("blob:")) {
                URL.revokeObjectURL(avatarPreview);
            }
        };
    }, [avatarPreview]);

    const selectAvatar = async (file: File) => {
        setSaveStatus("idle");
        setStatusMessage("");
        setOptimizingAvatar(true);

        try {
            const optimizedAvatar = await compressAvatarFile(file);
            setAvatarFile(optimizedAvatar);
            setAvatarPreview(URL.createObjectURL(optimizedAvatar));
        } catch (err: unknown) {
            setSaveStatus("error");
            setStatusMessage(
                err instanceof Error ? err.message : "Could not read avatar image.",
            );
        } finally {
            setOptimizingAvatar(false);
        }
    };

    const usernameChanged = username !== savedUsername;
    const usernameValid = USERNAME_PATTERN.test(username);

    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaveStatus("idle");
        setStatusMessage("");

        if (usernameChanged && !usernameValid) {
            setSaveStatus("error");
            setStatusMessage(
                "Username must be 3–20 characters: lowercase letters, numbers, or underscores.",
            );
            return;
        }

        try {
            const response = await updateUserMutation.mutateAsync({
                username: usernameChanged ? username : undefined,
                bio: bio.trim(),
                category,
                avatar: avatarFile ?? undefined,
            });

            setAvatarUrl(response.user.avatar);
            setAvatarFile(null);
            setAvatarPreview("");
            setUsername(response.user.username);

            if (usernameChanged && response.user.username !== username) {
                setSaveStatus("error");
                setStatusMessage(
                    "Profile saved, but the server didn't accept the new username.",
                );
                return;
            }

            setSaveStatus("success");
            setStatusMessage("Profile updated successfully!");
            setTimeout(() => setSaveStatus("idle"), 4000);
        } catch (err: unknown) {
            setSaveStatus("error");
            const msg =
                err instanceof Error ? err.message : "Failed to update profile. Please try again.";
            setStatusMessage(msg);
        }
    };

    if (ready && !authenticated) {
        return <PageSpinner label="Redirecting" />;
    }

    const cleanUsername = username.replace(/^@/, "");
    const avatarInitial = (displayName || username || "U").charAt(0).toUpperCase();

    return (
        <main>
            <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
                {/* COVER + IDENTITY */}
                <section>
                    <div className="relative h-28 overflow-hidden rounded-3xl border border-border bg-[#0D0D0F] sm:h-40">
                        {displayedAvatar ? (
                            <img
                                src={displayedAvatar}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 size-full scale-125 object-cover opacity-30 blur-3xl"
                            />
                        ) : null}
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-transparent to-[#0D0D0F]" />
                        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-primary/20 blur-3xl" />
                    </div>

                    <div className="-mt-10 flex flex-col gap-4 px-2 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between sm:px-6">
                        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
                            <Avatar className="size-20 shrink-0 rounded-2xl border-4 border-background shadow-xl sm:size-28">
                                <AvatarImage
                                    src={displayedAvatar}
                                    alt={displayName || username}
                                    className="size-full object-cover"
                                />
                                <AvatarFallback className="size-full rounded-2xl bg-[#151518] text-2xl font-bold text-primary">
                                    {avatarInitial}
                                </AvatarFallback>
                            </Avatar>

                            <div className="min-w-0 pb-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="truncate text-2xl font-semibold tracking-tight text-[#F5F7FA] sm:text-3xl">
                                        {displayName || (username ? `@${username}` : "WORTH User")}
                                    </h1>
                                    <BadgeCheck className="size-5 shrink-0 text-primary sm:size-6" />
                                    <span className="rounded-full border border-border bg-[#151518] px-2.5 py-0.5 text-xs font-medium text-[#8B9099]">
                                        {category}
                                    </span>
                                </div>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-sm">
                                    <span className="font-medium text-[#8B9099]">
                                        @{cleanUsername || "username"}
                                    </span>
                                    <span className="flex items-center gap-1 text-[#F5F7FA]">
                                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                                        <span className="font-semibold">
                                            {(matchedCreator?.rating ?? 4.98).toFixed(2)}
                                        </span>
                                        <span className="text-[#8B9099]">
                                            ({matchedCreator?.reviewsCount ?? 142})
                                        </span>
                                    </span>
                                    <span className="flex items-center gap-1 text-[#8B9099]">
                                        <Clock className="size-3.5 text-primary" />
                                        {matchedCreator?.responseRate ?? "99%"} response rate
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pb-1">
                            <Button
                                size="sm"
                                variant={isEditing ? "outline" : "default"}
                                onClick={() => setIsEditing((prev) => !prev)}
                            >
                                <User className="mr-1.5 size-3.5" />
                                {isEditing ? "View profile" : "Edit profile"}
                            </Button>
                        </div>
                    </div>
                </section>

                {/* EDIT PROFILE */}
                {isEditing ? (
                    <section className="mt-8 rounded-3xl border border-border bg-[#0D0D0F] p-5 sm:p-7">
                        <h2 className="text-base font-semibold text-[#F5F7FA]">
                            Edit Profile Information
                        </h2>
                        <p className="mt-1 text-xs text-[#8B9099]">
                            Update your personal identity details visible across WORTH
                        </p>

                        <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
                            {/* Profile Picture / Avatar */}
                            <div>
                                <label className="block text-xs font-medium text-[#F5F7FA]">
                                    Profile Picture
                                </label>
                                <div className="mt-2 flex items-center gap-4">
                                    <Avatar className="size-16 rounded-2xl border border-border bg-[#151518]">
                                        <AvatarImage
                                            src={displayedAvatar}
                                            alt={displayName || username}
                                            className="object-cover"
                                        />
                                        <AvatarFallback className="rounded-2xl bg-primary/10 text-base font-bold text-primary">
                                            {avatarInitial}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div className="flex-1">
                                        <label
                                            className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-[#121316] px-3.5 text-xs font-medium text-[#F5F7FA] transition-colors hover:border-primary/40 focus-within:border-primary/40 focus-within:ring-1 focus-within:ring-primary/30 ${
                                                optimizingAvatar ? "pointer-events-none opacity-60" : ""
                                            }`}
                                        >
                                            <Upload className="size-4 text-primary" />
                                            {optimizingAvatar
                                                ? "Processing..."
                                                : displayedAvatar
                                                  ? "Change image"
                                                  : "Upload image"}
                                            <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp"
                                                className="sr-only"
                                                disabled={optimizingAvatar}
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) {
                                                        void selectAvatar(file);
                                                    }
                                                    e.target.value = "";
                                                }}
                                            />
                                        </label>
                                        <p className="mt-1.5 text-[11px] text-[#8B9099]">
                                            {avatarFile
                                                ? "New image selected. Save changes to apply."
                                                : "PNG, JPG, or WebP up to 5MB"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Display Name & Username */}
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label className="block text-xs font-medium text-[#F5F7FA]">
                                        Display Name
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Your full or display name"
                                        value={displayName}
                                        onChange={(e) => setDisplayName(e.target.value)}
                                        className="mt-1.5 h-10 w-full rounded-xl border border-border bg-[#121316] px-3.5 text-xs text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30"
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-medium text-[#F5F7FA]">
                                            Username
                                        </label>
                                        <span className="text-[11px] text-[#8B9099]">
                                            {username.length}/20
                                        </span>
                                    </div>
                                    <div className="relative mt-1.5">
                                        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#8B9099]">
                                            @
                                        </span>
                                        <input
                                            type="text"
                                            placeholder="username"
                                            value={username}
                                            maxLength={20}
                                            autoComplete="off"
                                            spellCheck={false}
                                            onChange={(e) =>
                                                setUsername(
                                                    e.target.value
                                                        .toLowerCase()
                                                        .replace(/[^a-z0-9_]/g, ""),
                                                )
                                            }
                                            aria-invalid={usernameChanged && !usernameValid}
                                            className="h-10 w-full rounded-xl border border-border bg-[#121316] pl-7 pr-3.5 text-xs text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30 aria-invalid:border-[#EF4444]/60"
                                        />
                                    </div>
                                    <p className="mt-1.5 text-[11px] text-[#8B9099]">
                                        3–20 characters: letters, numbers, underscores
                                    </p>
                                </div>
                            </div>

                            {/* Category */}
                            <div>
                                <label className="block text-xs font-medium text-[#F5F7FA]">
                                    Category / Expertise
                                </label>
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className="mt-1.5 h-10 w-full rounded-xl border border-border bg-[#121316] px-3 text-xs text-[#F5F7FA] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30"
                                >
                                    {categoryOptions.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                            className="bg-[#0D0D0F] text-[#F5F7FA]"
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Bio */}
                            <div>
                                <div className="flex items-center justify-between">
                                    <label className="block text-xs font-medium text-[#F5F7FA]">
                                        Bio
                                    </label>
                                    <span className="text-[11px] text-[#8B9099]">
                                        {bio.length}/160
                                    </span>
                                </div>
                                <textarea
                                    rows={3}
                                    maxLength={160}
                                    placeholder="Write a brief bio describing your background, skills, and availability on WORTH..."
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                    className="mt-1.5 w-full rounded-xl border border-border bg-[#121316] p-3 text-xs leading-relaxed text-[#F5F7FA] placeholder-[#8B9099] outline-none transition-colors focus:border-primary/40 focus:ring-1 focus:ring-primary/30"
                                />
                            </div>

                            {/* Status Feedback */}
                            {saveStatus === "success" ? (
                                <div className="flex items-center gap-2 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/10 p-3 text-xs text-[#22C55E]">
                                    <Check className="size-4 shrink-0" />
                                    <span>{statusMessage}</span>
                                </div>
                            ) : null}

                            {saveStatus === "error" ? (
                                <div className="flex items-center gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
                                    <AlertCircle className="size-4 shrink-0" />
                                    <span>{statusMessage}</span>
                                </div>
                            ) : null}

                            <div className="flex items-center justify-end pt-2">
                                <Button
                                    type="submit"
                                    disabled={updateUserMutation.isPending}
                                    className="gap-2 px-6 text-xs font-semibold"
                                >
                                    {updateUserMutation.isPending ? (
                                        <>
                                            <RefreshCw className="size-3.5 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="size-3.5" />
                                            Save Changes
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </section>
                ) : null}
            </div>
        </main>
    );
}
