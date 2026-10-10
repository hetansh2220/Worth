import ProfileCard from "@/components/profile/profile-card";

export default function Page() {
  return (
    <div className="grid grid-cols-1 gap-6 p-4 lg:grid-cols-6">
      <ProfileCard />
      <ProfileCard />
      <ProfileCard />
      <ProfileCard />
      <ProfileCard />
      <ProfileCard />
    </div>
  );
}
