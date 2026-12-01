'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Save, Loader2, Check, ArrowLeft, CreditCard, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useSubscription } from '@/hooks/useSubscription';
import PassCard from '@/components/pricing/PassCard';
import YourControls from '@/components/severance/YourControls';

export default function ProfilePage() {
  const { data: session, status, update: updateSession } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);

  // Profile fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const { plan, isPro, isProPlus, loading: subLoading, openPortal, hasPass } = useSubscription();
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session?.user) {
      setName((session.user as any)?.name || '');
      setEmail(session.user?.email || '');
      setIsLoading(false);
    }
  }, [status, router, session]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || 'Failed to update profile');
        return;
      }
      await updateSession({ name });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);

    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json();
        setPasswordError(data.message || 'Failed to change password');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 2000);
    } catch {
      setPasswordError('An unexpected error occurred');
    } finally {
      setPasswordSaving(false);
    }
  }

  if (isLoading || !session?.user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
      </div>
    );
  }

  const userInitial = (session.user as any)?.name?.[0] || (session.user?.email?.[0] || 'U').toUpperCase();
  const userImage = (session.user as any)?.image || null;
  const isOAuthUser = (session.user as any)?.provider === 'google';

  return (
    <div className="min-h-screen bg-gradient-to-br from-secondary via-white to-secondary">
      <div className="max-w-2xl mx-auto px-6 py-12">
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary font-medium mb-6 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Dashboard
        </Link>

        {/* Profile Header */}
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <div className="flex items-center gap-6 mb-6">
            {userImage ? (
              <img src={userImage} alt="" className="w-20 h-20 rounded-full object-cover shadow-md" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-3xl font-semibold shadow-md">
                {userInitial}
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {(session.user as any)?.name || 'User'}
              </h1>
              <p className="text-gray-500 text-sm">{session.user?.email}</p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4 border-t border-gray-100 pt-6">
            <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{error}</p>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent outline-none transition"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full border border-gray-200 bg-gray-50 px-4 py-2.5 rounded-lg text-gray-500 cursor-not-allowed"
              />
              <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : saved ? (
                <Check className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saved ? 'Saved' : 'Save changes'}
            </button>
          </form>
        </div>

        {/* Transition Pass: status, one-click 14-day refund (report edge 4) */}
        <div className="mb-6">
          <PassCard />
        </div>

        {/* Legacy monthly subscribers keep managing their plan here */}
        {!subLoading && (isPro || isProPlus) && !hasPass && (
          <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-2">Monthly plan</h2>
            <p className="text-sm text-gray-600 mb-4">Your {plan === 'pro_plus' ? 'Pro+' : 'Pro'} plan keeps working until you cancel it.</p>
            <button
              onClick={async () => { setPortalLoading(true); await openPortal(); setPortalLoading(false); }}
              disabled={portalLoading}
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50"
            >
              {portalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
              Manage billing <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Your controls: export and delete everything (report edge 14) */}
        <div className="mb-6">
          <YourControls />
        </div>

        {/* Change Password — only for email/password users */}
        {!isOAuthUser && (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <form onSubmit={handleChangePassword} className="space-y-4">
              <h2 className="text-lg font-semibold text-gray-900">Change Password</h2>
              {passwordError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg">{passwordError}</p>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent outline-none transition"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent outline-none transition"
                  placeholder="At least 8 characters"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full border border-gray-300 px-4 py-2.5 rounded-lg focus:ring-2 focus:ring-ring focus:border-transparent outline-none transition"
                />
              </div>
              <button
                type="submit"
                disabled={passwordSaving}
                className="inline-flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors disabled:opacity-50"
              >
                {passwordSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : passwordSaved ? (
                  <Check className="w-4 h-4" />
                ) : null}
                {passwordSaved ? 'Password changed' : 'Change password'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
