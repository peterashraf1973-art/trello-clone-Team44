import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { changeAccountPassword, updateProfileAndVisibility } from "../api/auth";
import { useAuth } from "../context/AuthContext";

function compressImageToDataUrl(file, maxSize = 256, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function VisibilityControl({ label, value, onChange }) {
  return (
    <div className="flex flex-col justify-between gap-2 border-t border-slate-800 pt-4 sm:flex-row sm:items-center">
      <span className="text-sm font-medium text-slate-200">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-sm text-slate-100 focus:border-[#579dff] focus:outline-none"
      >
        <option value="anyone">Anyone</option>
        <option value="workspace">Workspace members</option>
        <option value="private">Only me</option>
      </select>
    </div>
  );
}

function PasswordInput({
  id,
  label,
  value,
  onChange,
  visible,
  onToggleVisibility,
  minLength,
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-400">
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          required
          minLength={minLength}
          value={value}
          onChange={onChange}
          className="w-full rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-sm text-white focus:border-[#579dff] focus:outline-none"
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="shrink-0 rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-[#579dff] hover:text-[#579dff]"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, loading, logout, setUser, setSessionToken } = useAuth();

  const [tab, setTab] = useState("profile");

  const [name, setName] = useState("");
  const [publicName, setPublicName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [imgError, setImgError] = useState(false);
  const [headerColor, setHeaderColor] = useState("#0c66e4");
  const [visibility, setVisibility] = useState({
    avatar: "anyone",
    fullName: "anyone",
    publicName: "anyone",
    bio: "workspace",
  });

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    newPass: false,
    confirm: false,
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  const hasPassword = user?.hasPassword ?? true;

  useEffect(() => {
    if (!loading && !user) {
      navigate("/login", { replace: true });
    }
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "");
    setPublicName(user.profile?.publicName || user.name || "");
    setBio(user.profile?.bio || "");
    setAvatarUrl(user.profile?.avatarUrl || "");
    setHeaderColor(user.profile?.headerColor || "#0c66e4");
    setVisibility({
      avatar: user.visibility?.avatar || "anyone",
      fullName: user.visibility?.fullName || "anyone",
      publicName: "anyone",
      bio: user.visibility?.bio || "workspace",
    });
  }, [user]);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  async function handleAvatarFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setProfileMsg({ type: "err", text: "Please select a valid image file." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMsg({ type: "err", text: "Image must be smaller than 5 MB." });
      return;
    }

    try {
      setProfileMsg(null);
      const dataUrl = await compressImageToDataUrl(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setProfileMsg({ type: "err", text: err.message || "Failed to process image." });
    } finally {
      e.target.value = "";
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await updateProfileAndVisibility({
        name,
        profile: { publicName, bio, avatarUrl, headerColor },
        visibility: { ...visibility, publicName: "anyone" },
      });
      setUser(res.user);
      setProfileMsg({ type: "ok", text: res.message || "Saved." });
    } catch (err) {
      setProfileMsg({
        type: "err",
        text: err.response?.data?.message || "Failed to save profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPasswordMsg(null);

    if (newPassword.length < 8) {
      setPasswordMsg({ type: "err", text: "New password must be at least 8 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "err", text: "Passwords do not match." });
      return;
    }

    setSavingPassword(true);
    try {
      const payload = hasPassword
        ? { currentPassword, newPassword }
        : { newPassword };
      const res = await changeAccountPassword(payload);
      if (res.token) setSessionToken(res.token);
      if (res.user) setUser(res.user);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswords({ current: false, newPass: false, confirm: false });
      setPasswordMsg({
        type: "ok",
        text: res.message || (hasPassword ? "Password changed." : "Password set."),
      });
    } catch (err) {
      setPasswordMsg({
        type: "err",
        text:
          err.response?.data?.message ||
          (hasPassword ? "Failed to change password." : "Failed to set password."),
      });
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#161a1d] text-slate-300">
        Loading...
      </div>
    );
  }

  const initials = (publicName || name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-[#161a1d] text-slate-100">
      <header className="border-b border-slate-800 bg-[#1d2125]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm font-bold text-[#579dff]">
              Account
            </Link>
            <Link to="/workspaces" className="text-xs text-slate-400 hover:text-slate-200">
              Workspaces
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">{user.email}</span>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
              className="rounded border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-6 py-10 md:grid-cols-12">
        <aside className="space-y-1 md:col-span-3">
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`w-full rounded-md px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-200 ${
              tab === "profile" ? "bg-[#1c2b41] text-[#579dff]" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Profile and visibility
          </button>
          <button
            type="button"
            onClick={() => setTab("password")}
            className={`w-full rounded-md px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-200 ${
              tab === "password" ? "bg-[#1c2b41] text-[#579dff]" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            {hasPassword ? "Change password" : "Set password"}
          </button>
        </aside>

        <main className="md:col-span-9">
          {tab === "profile" ? (
            <form key="profile" onSubmit={handleSaveProfile} className="animate-tab space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-white">Profile and visibility</h1>
                <p className="mt-1 text-sm text-slate-400">
                  Update your profile details and visibility preferences.
                </p>
              </div>

              {profileMsg && (
                <div
                  className={`rounded-md border px-4 py-3 text-sm ${
                    profileMsg.type === "ok"
                      ? "border-emerald-700 bg-emerald-950/50 text-emerald-300"
                      : "border-rose-700 bg-rose-950/50 text-rose-300"
                  }`}
                >
                  {profileMsg.text}
                </div>
              )}

              <section className="overflow-hidden rounded-lg border border-slate-800 bg-[#1d2125]">
                <div className="h-16 w-full" style={{ backgroundColor: headerColor }} />

                <div className="space-y-6 p-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-3">
                      <span className="block text-xs font-semibold text-slate-400">
                        Profile photo
                      </span>
                      <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-slate-700 bg-[#227d9b] text-lg font-bold text-white">
                          {avatarUrl && !imgError ? (
                            <img
                              src={avatarUrl}
                              alt={publicName || name}
                              onError={() => setImgError(true)}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="cursor-pointer rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-[#579dff] hover:text-[#579dff]">
                            Upload photo
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarFileChange}
                              className="hidden"
                            />
                          </label>

                          {avatarUrl && (
                            <button
                              type="button"
                              onClick={() => setAvatarUrl("")}
                              className="rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="block text-xs font-semibold text-slate-400">
                        Header color
                      </label>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={headerColor}
                          onChange={(e) => setHeaderColor(e.target.value)}
                          className="h-10 w-14 cursor-pointer rounded border border-slate-700 bg-transparent"
                        />
                        <span className="text-sm text-slate-300">{headerColor}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 border-t border-slate-800 pt-5">
                    <h2 className="text-base font-bold text-white">About you</h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400">
                          Full name
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-sm text-white focus:border-[#579dff] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-400">
                          Public name
                        </label>
                        <input
                          type="text"
                          required
                          value={publicName}
                          onChange={(e) => setPublicName(e.target.value)}
                          className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-sm text-white focus:border-[#579dff] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400">Bio</label>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-slate-700 bg-[#161a1d] px-3 py-2 text-sm text-white focus:border-[#579dff] focus:outline-none"
                      />
                    </div>

                    <VisibilityControl
                      label="Who can see your full name?"
                      value={visibility.fullName}
                      onChange={(v) => setVisibility((prev) => ({ ...prev, fullName: v }))}
                    />
                    <VisibilityControl
                      label="Who can see your bio?"
                      value={visibility.bio}
                      onChange={(v) => setVisibility((prev) => ({ ...prev, bio: v }))}
                    />
                    <VisibilityControl
                      label="Who can see your profile photo and header?"
                      value={visibility.avatar}
                      onChange={(v) => setVisibility((prev) => ({ ...prev, avatar: v }))}
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="rounded-md bg-[#579dff] px-5 py-2 text-sm font-semibold text-[#101214] hover:bg-[#85b8ff] disabled:opacity-60"
                    >
                      {savingProfile ? "Saving..." : "Save changes"}
                    </button>
                  </div>
                </div>
              </section>
            </form>
          ) : (
            <form key="password" onSubmit={handleChangePassword} className="animate-tab space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {hasPassword ? "Change password" : "Set password"}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  {hasPassword
                    ? "Enter your current password and a new password (minimum 8 characters)."
                    : "You signed in with Google. Set a password (minimum 8 characters) to also sign in with email and password."}
                </p>
              </div>

              {passwordMsg && (
                <div
                  className={`rounded-md border px-4 py-3 text-sm ${
                    passwordMsg.type === "ok"
                      ? "border-emerald-700 bg-emerald-950/50 text-emerald-300"
                      : "border-rose-700 bg-rose-950/50 text-rose-300"
                  }`}
                >
                  {passwordMsg.text}
                </div>
              )}

              <section className="space-y-4 rounded-lg border border-slate-800 bg-[#1d2125] p-6">
                {hasPassword && (
                  <PasswordInput
                    id="current-password"
                    label="Current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    visible={showPasswords.current}
                    onToggleVisibility={() =>
                      setShowPasswords((prev) => ({ ...prev, current: !prev.current }))
                    }
                  />
                )}
                <PasswordInput
                  id="new-password"
                  label="New password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  visible={showPasswords.newPass}
                  onToggleVisibility={() =>
                    setShowPasswords((prev) => ({ ...prev, newPass: !prev.newPass }))
                  }
                />
                <PasswordInput
                  id="confirm-password"
                  label="Confirm new password"
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  visible={showPasswords.confirm}
                  onToggleVisibility={() =>
                    setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))
                  }
                />
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="rounded-md bg-[#579dff] px-5 py-2 text-sm font-semibold text-[#101214] hover:bg-[#85b8ff] disabled:opacity-60"
                  >
                    {savingPassword
                      ? hasPassword
                        ? "Updating..."
                        : "Saving..."
                      : hasPassword
                        ? "Change password"
                        : "Set password"}
                  </button>
                </div>
              </section>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}