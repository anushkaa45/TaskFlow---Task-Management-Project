import { useEffect, useRef, useState } from "react";

import {
  Settings,
  UserRound,
  Mail,
  ShieldCheck,
  BriefcaseBusiness,
  Info,
  Camera,
  Upload,
  Trash2,
  Pencil,
  Save,
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import userService from "../services/userService";

export default function SettingsPage() {
  const { user, setUser } = useAuth();

  const fileInputRef = useRef(null);

  const [profile, setProfile] = useState(user || {});
  const [name, setName] = useState(user?.name || "");

  const [photoUrl, setPhotoUrl] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Load current user's profile
  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      try {
        setLoading(true);
        setErrorMessage("");

        const data = await userService.getCurrentUser();

        if (cancelled) return;

        setProfile(data);
        setName(data.name || "");

        setUser((currentUser) => ({
          ...currentUser,
          ...data,
        }));

        // Load profile photo using authenticated API
        if (data.profilePhotoUrl && data.id) {
          try {
            const blob = await userService.getProfilePhoto(data.id);

            if (!cancelled) {
              setPhotoUrl(URL.createObjectURL(blob));
            }
          } catch (error) {
            console.error(
              "Profile photo loading failed:",
              error
            );
          }
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error.response?.data?.message ||
              "Unable to load your profile."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [setUser]);

  // Clean up temporary image URLs
  useEffect(() => {
    return () => {
      if (photoUrl) {
        URL.revokeObjectURL(photoUrl);
      }
    };
  }, [photoUrl]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const userName = profile?.name || "Not available";
  const userEmail = profile?.email || "Not available";

  const userRole = String(profile?.role || "MEMBER").replaceAll(
    "_",
    " "
  );

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const displayPhoto = previewUrl || photoUrl;

  const getErrorMessage = (error, fallback) => {
    return (
      error.response?.data?.message ||
      error.message ||
      fallback
    );
  };

  // Enable profile editing
  const handleEdit = () => {
    setName(profile?.name || "");
    setIsEditing(true);
    setSuccessMessage("");
    setErrorMessage("");
  };

  // Cancel profile editing
  const handleCancelEdit = () => {
    setName(profile?.name || "");
    setIsEditing(false);
    setErrorMessage("");
  };

  // Save updated profile
  const handleSaveProfile = async () => {
    const trimmedName = name.trim();

    if (trimmedName.length < 3 || trimmedName.length > 100) {
      setErrorMessage(
        "Name must be between 3 and 100 characters."
      );
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const updatedUser =
        await userService.updateCurrentUserProfile({
          name: trimmedName,
        });

      setProfile((current) => ({
        ...current,
        ...updatedUser,
      }));

      setUser((currentUser) => ({
        ...currentUser,
        ...updatedUser,
      }));

      setName(updatedUser.name);
      setIsEditing(false);

      setSuccessMessage("Profile updated successfully!");
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to update profile.")
      );
    } finally {
      setSaving(false);
    }
  };

  // Select profile photo
  const handlePhotoSelection = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSuccessMessage("");
    setErrorMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setErrorMessage(
        "Please select a JPG, PNG, or WEBP image."
      );

      event.target.value = "";
      return;
    }

    // Maximum 5 MB
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(
        "Image size must be less than 5 MB."
      );

      event.target.value = "";
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Upload profile photo
  const handleUploadPhoto = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select a photo first.");
      return;
    }

    try {
      setUploading(true);
      setErrorMessage("");
      setSuccessMessage("");

      const updatedUser =
        await userService.uploadProfilePhoto(selectedFile);

      setProfile((current) => ({
        ...current,
        ...updatedUser,
      }));

      // Notify DashboardLayout to refresh the profile photo
      setUser((currentUser) => ({
        ...currentUser,
        ...updatedUser,
        profilePhotoRevision: Date.now(),
      }));

      setSelectedFile(null);
      setPreviewUrl(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Fetch the saved photo from the backend
      try {
        const blob = await userService.getProfilePhoto(
          updatedUser.id
        );

        setPhotoUrl(URL.createObjectURL(blob));
      } catch (photoError) {
        console.error(
          "Photo saved, but preview could not be refreshed:",
          photoError
        );
      }

      setSuccessMessage(
        "Profile photo uploaded successfully!"
      );
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to upload photo.")
      );
    } finally {
      setUploading(false);
    }
  };

  // Remove profile photo
  const handleRemovePhoto = async () => {
    if (
      !window.confirm(
        "Are you sure you want to remove your profile photo?"
      )
    ) {
      return;
    }

    try {
      setRemoving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const updatedUser =
        await userService.removeProfilePhoto();

      setProfile((current) => ({
        ...current,
        ...updatedUser,
      }));

      // Notify DashboardLayout to refresh the profile photo
      setUser((currentUser) => ({
        ...currentUser,
        ...updatedUser,
        profilePhotoRevision: Date.now(),
      }));

      setPhotoUrl(null);
      setPreviewUrl(null);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccessMessage(
        "Profile photo removed successfully!"
      );
    } catch (error) {
      setErrorMessage(
        getErrorMessage(error, "Unable to remove photo.")
      );
    } finally {
      setRemoving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2
          size={32}
          className="animate-spin text-sky-700"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-8">

      {/* Heading */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
          <Settings size={25} />
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">
            Settings
          </h1>

          <p className="text-sm text-slate-500">
            Manage your account information and workspace details.
          </p>
        </div>
      </div>

      {/* Success Message */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={19} />
          {successMessage}
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {errorMessage}
        </div>
      )}

      {/* Profile Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-slate-800">
            Account Information
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage your personal TaskFlow profile.
          </p>
        </div>

        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-6">

          {/* Profile Photo */}
          <div className="flex flex-col items-center gap-3 sm:items-start">

            <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-sky-600 text-3xl font-extrabold text-white shadow-md">

              {displayPhoto ? (
                <img
                  src={displayPhoto}
                  alt="Profile"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials || "U"
              )}

            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelection}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || removing}
              className="flex items-center gap-2 rounded-lg border border-sky-200 px-3 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50 disabled:opacity-50"
            >
              <Camera size={16} />
              Choose Photo
            </button>

          </div>

          {/* User Details */}
          <div className="min-w-0 flex-1">

            <h3 className="text-xl font-bold text-slate-800">
              {userName}
            </h3>

            <p className="mt-1 break-all text-sm text-slate-500">
              {userEmail}
            </p>

            <span className="mt-3 inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              {userRole}
            </span>

            <p className="mt-3 text-xs text-slate-400">
              JPG, PNG or WEBP. Maximum file size: 5 MB.
            </p>

            {selectedFile && (
              <div className="mt-4 flex flex-wrap items-center gap-3">

                <button
                  type="button"
                  onClick={handleUploadPhoto}
                  disabled={uploading}
                  className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
                >
                  {uploading ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Upload size={16} />
                  )}

                  {uploading ? "Uploading..." : "Upload Photo"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    setPreviewUrl(null);

                    if (fileInputRef.current) {
                      fileInputRef.current.value = "";
                    }
                  }}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <X size={16} />
                  Cancel
                </button>

              </div>
            )}

            {photoUrl && !selectedFile && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                disabled={removing}
                className="mt-4 flex items-center gap-2 text-sm font-semibold text-red-500 transition hover:text-red-700 disabled:opacity-50"
              >
                {removing ? (
                  <Loader2
                    size={16}
                    className="animate-spin"
                  />
                ) : (
                  <Trash2 size={16} />
                )}

                Remove Photo
              </button>
            )}

          </div>
        </div>
      </div>

      {/* Profile Details */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Profile Details
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Update your personal account information.
            </p>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={handleEdit}
              className="flex items-center gap-2 rounded-lg border border-sky-200 px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-50"
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          )}

        </div>

        <div className="grid gap-5 sm:grid-cols-2">

          {/* Full Name */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-100">

            <div className="flex items-center gap-2 text-slate-500">
              <UserRound size={18} />

              <span className="text-xs font-semibold uppercase tracking-wide">
                Full Name
              </span>
            </div>

            {isEditing ? (
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={100}
                placeholder="Enter your full name"
                className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            ) : (
              <p className="mt-3 font-semibold text-slate-800">
                {userName}
              </p>
            )}

          </div>

          {/* Email */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-100">

            <div className="flex items-center gap-2 text-slate-500">
              <Mail size={18} />

              <span className="text-xs font-semibold uppercase tracking-wide">
                Email Address
              </span>
            </div>

            <p className="mt-3 break-all font-semibold text-slate-800">
              {userEmail}
            </p>

          </div>

          {/* Role */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-100">

            <div className="flex items-center gap-2 text-slate-500">
              <ShieldCheck size={18} />

              <span className="text-xs font-semibold uppercase tracking-wide">
                Account Role
              </span>
            </div>

            <p className="mt-3 font-semibold text-slate-800">
              {userRole}
            </p>

          </div>

          {/* Workspace */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-100">

            <div className="flex items-center gap-2 text-slate-500">
              <BriefcaseBusiness size={18} />

              <span className="text-xs font-semibold uppercase tracking-wide">
                Workspace
              </span>
            </div>

            <p className="mt-3 font-semibold text-slate-800">
              TaskFlow
            </p>

          </div>

        </div>

        {/* Save and Cancel */}
        {isEditing && (
          <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">

            <button
              type="button"
              onClick={handleCancelEdit}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <X size={16} />
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving..." : "Save Changes"}
            </button>

          </div>
        )}

      </div>

      {/* Information */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-100 bg-sky-50 p-4">

        <Info
          size={20}
          className="mt-0.5 shrink-0 text-sky-700"
        />

        <div>
          <h3 className="text-sm font-bold text-sky-900">
            Account Information
          </h3>

          <p className="mt-1 text-sm leading-6 text-sky-800">
            You can update your profile name and profile
            photo here. Your email address and account
            role are managed by the workspace.
          </p>
        </div>

      </div>

    </div>
  );
}