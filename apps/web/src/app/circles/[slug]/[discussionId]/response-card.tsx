"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleEditor } from "@/components/circle-editor";

interface Response {
  id: string;
  body: string;
  body_html?: string;
  edited_at: string | null;
  inserted_at: string;
  author: { id: string; username: string; display_name: string; avatar_url: string | null } | null;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

export default function ResponseCard({
  response: r,
  currentUserId,
  onDelete,
  onEdit,
}: {
  response: Response;
  currentUserId: string;
  onDelete: () => void;
  onEdit: (responseId: string, bodyHtml: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const isOwn = r.author?.id === currentUserId;
  const displayBody = r.body_html || r.body;

  const handleSave = async (html: string) => {
    setSaving(true);
    const ok = await onEdit(r.id, html);
    setSaving(false);
    if (ok) setEditing(false);
  };

  return (
    <div className="circle-response">
      {r.author?.avatar_url ? (
        <Link href={`/${r.author.username}`} data-calling-card={r.author.username}>
          <img src={r.author.avatar_url} alt="" className="circle-response-avatar" />
        </Link>
      ) : (
        <div className="circle-response-avatar" style={{ background: "var(--border)" }} />
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
          {r.author && (
            <Link href={`/${r.author.username}`} data-calling-card={r.author.username} style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--foreground)", textDecoration: "none" }}>
              {r.author.display_name || r.author.username}
            </Link>
          )}
          <span style={{ fontSize: "0.75rem", color: "var(--muted)" }}>
            {timeAgo(r.inserted_at)}
          </span>
          {r.edited_at && (
            <span style={{ fontSize: "0.6875rem", color: "var(--muted)", fontStyle: "italic" }} title={`Edited ${new Date(r.edited_at).toLocaleString()}`}>
              (edited)
            </span>
          )}
        </div>

        {editing ? (
          <div style={{ marginTop: "0.25rem" }}>
            <CircleEditor
              onSubmit={handleSave}
              initialContent={displayBody}
              placeholder="Edit your response…"
              compact
              maxLength={6000}
              submitLabel={saving ? "Saving..." : "Save"}
              disabled={saving}
              autoFocus
            />
            <button
              onClick={() => setEditing(false)}
              style={{ fontSize: "0.75rem", color: "var(--muted)", background: "none", border: "none", cursor: "pointer", padding: 0, marginTop: "0.25rem" }}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <div
              className="prose-discussion"
              dangerouslySetInnerHTML={{ __html: displayBody }}
            />

            {isOwn && (
              <div style={{ display: "flex", gap: "0.75rem", marginTop: "0.25rem" }}>
                <button
                  onClick={() => setEditing(true)}
                  style={{ fontSize: "0.75rem", color: "var(--muted)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                >
                  Edit
                </button>
                <button
                  onClick={onDelete}
                  style={{ fontSize: "0.75rem", color: "var(--muted)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
                >
                  Delete
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
