"use client";

export function ProfileAvatar({
  name,
  avatarData,
  size = "md",
  editable = false,
}: {
  name?: string;
  avatarData?: string;
  size?: "sm" | "md";
  editable?: boolean;
}) {
  const initial = (name?.trim().charAt(0) || "K").toUpperCase();
  return (
    <span className={`profile-avatar profile-avatar-${size}`} aria-label="Foto profil">
      {avatarData ? (
        // Stored as a validated local data URL, not an external image source.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatarData} alt="Foto profil" />
      ) : (
        initial
      )}
      {editable ? <span className="profile-avatar-camera" aria-hidden><CameraIcon /></span> : null}
    </span>
  );
}

function CameraIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M4 8a2 2 0 0 1 2-2h2l1.4-2h5.2L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="12.5" r="3" stroke="currentColor" strokeWidth="2"/></svg>;
}
