import { useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { supabase } from "../api/supabase";
import { removeImage, uploadImage, validateImageFile } from "../api/storage";
import { useAuth } from "../context/AuthContext";

const AVATAR_BUCKET = "avatars";

export default function Settings() {
  const { user } = useAuth();

  const [fullName, setFullName] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!user) return;
    setFullName(user.user_metadata?.full_name || "");
    setPreviewUrl(user.user_metadata?.avatar_url || "");
  }, [user]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file);
      setError("");
      setSuccess("");
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      setError(err.message);
      event.target.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    let newAvatarPath = "";
    const oldAvatarPath = user?.user_metadata?.avatar_path || "";

    try {
      let avatarUrl = user?.user_metadata?.avatar_url || "";
      let avatarPath = oldAvatarPath;

      if (selectedFile) {
        const uploaded = await uploadImage(selectedFile, AVATAR_BUCKET, "avatars");
        avatarUrl = uploaded.publicUrl;
        avatarPath = uploaded.filePath;
        newAvatarPath = uploaded.filePath;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: fullName.trim(),
          avatar_url: avatarUrl,
          avatar_path: avatarPath,
        },
      });

      if (updateError) throw updateError;

      // Clean up the replaced avatar file once updateUser succeeds
      if (newAvatarPath && oldAvatarPath && oldAvatarPath !== newAvatarPath) {
        await removeImage(oldAvatarPath, AVATAR_BUCKET);
      }

      setSelectedFile(null);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      if (newAvatarPath) {
        await removeImage(newAvatarPath, AVATAR_BUCKET);
      }
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  const initial = (fullName || user?.email || "A").charAt(0).toUpperCase();

  return (
    <section className="glass panel" style={{ maxWidth: 620 }}>
      <h3>Admin Profile</h3>
      <p className="muted" style={{ marginBottom: 22 }}>
        Update how your name and avatar appear in the dashboard.
      </p>

      {error && <div className="error-banner">{error}</div>}
      {success && <div className="success-banner">{success}</div>}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="image-upload-row">
          {previewUrl ? (
            <img src={previewUrl} alt="Avatar" className="avatar avatar-lg avatar-img" />
          ) : (
            <div className="avatar avatar-lg">{initial}</div>
          )}

          <label className="btn-secondary upload-label">
            <Upload size={15} />
            <span>{previewUrl ? "Change Avatar" : "Upload Avatar"}</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              hidden
            />
          </label>
        </div>

        <label className="field">
          <span>Display Name</span>
          <input
            type="text"
            className="control-input"
            placeholder="Your name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Email (read-only)</span>
          <input
            type="email"
            className="control-input"
            value={user?.email || ""}
            disabled
          />
        </label>

        <label className="field">
          <span>User ID</span>
          <input
            type="text"
            className="control-input"
            value={user?.id || ""}
            disabled
          />
        </label>

        <div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </form>
    </section>
  );
}
