import { Suspense } from "react";
import ProfileClient from "./ProfileClient";

export const metadata = {
  title: "Profile — SandiParty",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileClient />
    </Suspense>
  );
}
