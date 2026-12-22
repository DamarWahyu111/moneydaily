"use client";

import {
  changePasswordAction,
  confirmEmailVerificationAction,
  deleteAccountAction,
  requestEmailVerificationAction,
  updateProfileAction,
} from "@/actions/auth";
import { PasswordInput } from "@/components/password-input";
import { clearClientSessionToken } from "@/components/session-bridge";
import { Button, Card, Field, inputClass, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import {
  ensureNotificationServiceWorker,
  showAppNotification,
} from "@/lib/notifications";
import {
  hasAppPin,
  isValidPin,
  removeAppPin,
  setAppPin,
  verifyAppPin,
} from "@/lib/pin-lock";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AkunPage() {
  const { user, apply } = useFinance();
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [profileMsg, setProfileMsg] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyHint, setVerifyHint] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteErr, setDeleteErr] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [reminderOn, setReminderOn] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("kas_daily_reminder") === "1";
  });
  const [notifStatus, setNotifStatus] = useState("");
  const [pinEnabled, setPinEnabled] = useState(() =>
    user?.id ? hasAppPin(user.id) : false,
  );
  const [pinAction, setPinAction] = useState<"none" | "change" | "disable">("none");
  const [pinInput, setPinInput] = useState("");
  const [pinOld, setPinOld] = useState("");
  const [pinMsg, setPinMsg] = useState("");
  const [pinErr, setPinErr] = useState("");

  async function toggleReminder() {
    if (reminderOn) {
      localStorage.setItem("kas_daily_reminder", "0");
      setReminderOn(false);
      setNotifStatus("Pengingat harian dimatikan.");
      return;
    }
    if (typeof Notification === "undefined") {
      setNotifStatus("Browser ini belum mendukung notifikasi.");
      return;
    }
    const perm =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
    if (perm !== "granted") {
      setNotifStatus("Izin notifikasi ditolak browser.");
      return;
    }
    localStorage.setItem("kas_daily_reminder", "1");
    setReminderOn(true);
    await ensureNotificationServiceWorker();
    setNotifStatus("Pengingat harian aktif.");
  }

  async function sendTestNotification() {
    setNotifStatus("");
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      setNotifStatus("Aktifkan pengingat dulu agar bisa tes notifikasi.");
      return;
    }
    const res = await showAppNotification(
      "Kas Harian",
      "Pengingat aktif! Jangan lupa catat pengeluaran hari ini.",
    );
    setNotifStatus(
      res.ok ? "Notifikasi tes dikirim. Cek panel notifikasi HP/browser." : res.error,
    );
  }

  return (
    <div className="space-y-4">
      <ScreenTitle title="Akun & Keamanan" subtitle={user?.email} back />

      <Card className="space-y-3">
        <p className="font-medium">Profil</p>
        <Field label="Nama">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        {profileMsg ? <p className="text-xs text-income">{profileMsg}</p> : null}
        <Button
          className="w-full"
          onClick={async () => {
            setProfileMsg("");
            const res = await updateProfileAction(name);
            if (apply(res)) setProfileMsg("Nama diperbarui.");
          }}
        >
          Simpan nama
        </Button>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-medium">Verifikasi Gmail</p>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs ${
              user?.emailVerified
                ? "bg-income/10 text-income"
                : "bg-amber/20 text-navy"
            }`}
          >
            {user?.emailVerified ? "Terverifikasi" : "Belum verifikasi"}
          </span>
        </div>
        {!user?.emailVerified ? (
          <>
            {verifyHint ? (
              <p className="rounded-xl bg-cream-2 px-3 py-2 text-xs text-navy">
                {verifyHint}
              </p>
            ) : null}
            <Button
              variant="soft"
              className="w-full"
              onClick={async () => {
                const res = await requestEmailVerificationAction();
                if (!res.ok) return;
                setVerifyHint(
                  res.emailError
                    ? `Email Resend ditolak (${res.emailError}). Kode sementara: ${res.devCode}`
                    : res.devCode
                      ? `Mode lokal tanpa SMTP: kode verifikasi ${res.devCode}`
                      : "Kode verifikasi dikirim ke Gmail kamu.",
                );
              }}
            >
              Kirim kode verifikasi
            </Button>
            <div className="flex gap-2">
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="Kode 6 digit"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
              />
              <Button
                onClick={async () => {
                  const res = await confirmEmailVerificationAction(verifyCode);
                  if (apply(res)) {
                    setVerifyCode("");
                    setVerifyHint("");
                  }
                }}
              >
                Cek
              </Button>
            </div>
          </>
        ) : (
          <p className="text-xs text-muted">Email Gmail kamu sudah terverifikasi.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <p className="font-medium">Ganti kata sandi</p>
        {pwErr ? <p className="text-xs text-expense">{pwErr}</p> : null}
        {pwMsg ? <p className="text-xs text-income">{pwMsg}</p> : null}
        <Field label="Kata sandi lama">
          <PasswordInput
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi lama"
          />
        </Field>
        <Field label="Kata sandi baru">
          <PasswordInput
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            minLength={8}
          />
        </Field>
        <Field label="Ulangi kata sandi baru">
          <PasswordInput
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Ulangi kata sandi baru"
            minLength={8}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            setPwErr("");
            setPwMsg("");
            const res = await changePasswordAction({
              currentPassword,
              newPassword,
              confirmPassword,
            });
            if (!res.ok) {
              setPwErr(res.error);
              return;
            }
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setPwMsg("Kata sandi berhasil diganti.");
          }}
        >
          Ganti sandi
        </Button>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Pengingat harian</p>
            <p className="text-xs text-muted">
              Ingatkan jika hari ini belum ada catatan transaksi
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs ${
              reminderOn ? "bg-income/10 text-income" : "bg-cream-2 text-muted"
            }`}
          >
            {reminderOn ? "Aktif" : "Mati"}
          </span>
        </div>
        {notifStatus ? <p className="text-xs text-muted">{notifStatus}</p> : null}
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" onClick={toggleReminder}>
            {reminderOn ? "Matikan" : "Aktifkan"}
          </Button>
          {reminderOn ? (
            <Button variant="soft" onClick={sendTestNotification}>
              Tes
            </Button>
          ) : null}
        </div>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Kunci PIN aplikasi</p>
            <p className="text-xs text-muted">
              Minta PIN 4–6 digit saat membuka aplikasi di perangkat ini
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs ${
              pinEnabled ? "bg-income/10 text-income" : "bg-cream-2 text-muted"
            }`}
          >
            {pinEnabled ? "Aktif" : "Mati"}
          </span>
        </div>
        {pinErr ? <p className="text-xs text-expense">{pinErr}</p> : null}
        {pinMsg ? <p className="text-xs text-income">{pinMsg}</p> : null}
        {pinEnabled ? (
          <>
            <div className="flex gap-2">
              <Button
                variant="soft"
                className="flex-1"
                onClick={() => {
                  setPinErr("");
                  setPinMsg("");
                  setPinOld("");
                  setPinInput("");
                  setPinAction("change");
                }}
              >
                Ganti PIN
              </Button>
              <Button
                variant="soft"
                className="flex-1 text-expense"
                onClick={() => {
                  setPinErr("");
                  setPinMsg("");
                  setPinOld("");
                  setPinInput("");
                  setPinAction("disable");
                }}
              >
                Matikan
              </Button>
            </div>
            {pinAction !== "none" ? (
              <div className="space-y-3 rounded-xl bg-cream-2/70 p-3">
                <Field label="PIN saat ini">
                  <input
                    className={inputClass}
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Masukkan PIN lama"
                    value={pinOld}
                    onChange={(e) => setPinOld(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </Field>
                {pinAction === "change" ? (
                  <Field label="PIN baru">
                    <input
                      className={inputClass}
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="4–6 digit angka"
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </Field>
                ) : (
                  <p className="text-xs text-muted">Masukkan PIN saat ini untuk mematikan kunci aplikasi.</p>
                )}
                <div className="flex gap-2">
                  <Button variant="soft" className="flex-1" onClick={() => {
                    setPinAction("none");
                    setPinOld("");
                    setPinInput("");
                    setPinErr("");
                  }}>Batal</Button>
                  <Button className="flex-1" variant={pinAction === "disable" ? "danger" : "primary"} onClick={async () => {
                    if (!user?.id) return;
                    setPinErr("");
                    setPinMsg("");
                    if (!(await verifyAppPin(user.id, pinOld))) {
                      setPinErr("PIN saat ini salah.");
                      return;
                    }
                    if (pinAction === "change") {
                      if (!isValidPin(pinInput)) {
                        setPinErr("PIN baru harus 4–6 digit angka.");
                        return;
                      }
                      await setAppPin(user.id, pinInput);
                      setPinMsg("PIN diperbarui.");
                    } else {
                      removeAppPin(user.id);
                      setPinEnabled(false);
                      setPinMsg("Kunci PIN dimatikan.");
                    }
                    setPinAction("none");
                    setPinOld("");
                    setPinInput("");
                  }}>{pinAction === "change" ? "Simpan PIN" : "Matikan PIN"}</Button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex gap-2">
            <input
              className={inputClass}
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="Buat PIN 4–6 digit"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
            <Button
              onClick={async () => {
                if (!user?.id) return;
                setPinErr("");
                setPinMsg("");
                if (!isValidPin(pinInput)) {
                  setPinErr("PIN harus 4–6 digit angka.");
                  return;
                }
                await setAppPin(user.id, pinInput);
                setPinEnabled(true);
                setPinInput("");
                setPinMsg("Kunci PIN aktif. PIN akan diminta saat aplikasi dibuka lagi.");
              }}
            >
              Pasang
            </Button>
          </div>
        )}
      </Card>

      <Card className="space-y-3 border border-expense/25">
        <div>
          <p className="font-medium text-expense">Hapus akun</p>
          <p className="text-xs text-muted">
            Semua data rekening, transaksi, dan anggaran akan dihapus permanen.
          </p>
        </div>
        {!showDelete ? (
          <Button
            variant="danger"
            className="w-full"
            onClick={() => setShowDelete(true)}
          >
            Hapus akun saya
          </Button>
        ) : (
          <div className="space-y-3">
            {deleteErr ? <p className="text-xs text-expense">{deleteErr}</p> : null}
            <Field label="Konfirmasi kata sandi">
              <PasswordInput
                value={deletePassword}
                onChange={setDeletePassword}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi kamu"
              />
            </Field>
            <div className="flex gap-2">
              <Button
                variant="soft"
                className="flex-1"
                onClick={() => {
                  setShowDelete(false);
                  setDeletePassword("");
                  setDeleteErr("");
                }}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                className="flex-1"
                onClick={async () => {
                  setDeleteErr("");
                  const res = await deleteAccountAction(deletePassword);
                  if (!res.ok) {
                    setDeleteErr(res.error);
                    return;
                  }
                  clearClientSessionToken();
                  router.replace("/masuk");
                }}
              >
                Ya, hapus permanen
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
