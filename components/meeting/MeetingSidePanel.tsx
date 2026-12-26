"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Info,
  MessageSquare,
  Search,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { ChatMessageItem, MeetingItem } from "@/lib/meetings";

export type SidePanelTab = "chat" | "participants" | "details" | null;

export interface LivePresenceMember {
  userId: string;
  displayName: string;
  micEnabled?: boolean;
  camEnabled?: boolean;
}

interface MeetingSidePanelProps {
  activeTab: SidePanelTab;
  onClose: () => void;
  onSelectTab: (tab: Exclude<SidePanelTab, null>) => void;
  meeting: MeetingItem;
  currentUserId: string;
  isHost: boolean;
  messages: ChatMessageItem[];
  chatError: string;
  sendingMessage: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onRemoveParticipant: (targetUserId: string) => Promise<void>;
  liveMembers: LivePresenceMember[];
}

export function MeetingSidePanel({
  activeTab,
  onClose,
  onSelectTab,
  meeting,
  currentUserId,
  isHost,
  messages,
  chatError,
  sendingMessage,
  onSendMessage,
  onRemoveParticipant,
  liveMembers,
}: MeetingSidePanelProps) {
  const [chatInput, setChatInput] = useState("");
  const [peopleQuery, setPeopleQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);

  const mergedPeople = useMemo(() => {
    const dbParticipants = meeting.participants ?? [];
    const byUser = new Map<
      string,
      {
        userId: string;
        displayName: string;
        role: string;
        isLive: boolean;
        leftAt: string | null;
      }
    >();

    for (const p of dbParticipants) {
      const isLive = liveMembers.some((m) => m.userId === p.userId);
      byUser.set(p.userId, {
        userId: p.userId,
        displayName: p.displayName || "Participant",
        role: p.role,
        isLive,
        leftAt: p.leftAt,
      });
    }

    for (const m of liveMembers) {
      const existing = byUser.get(m.userId);
      if (existing) {
        existing.isLive = true;
      } else {
        byUser.set(m.userId, {
          userId: m.userId,
          displayName: m.displayName || "Participant",
          role: m.userId === meeting.hostId ? "host" : "participant",
          isLive: true,
          leftAt: null,
        });
      }
    }

    const q = peopleQuery.trim().toLowerCase();
    const list = Array.from(byUser.values()).sort((a, b) => {
      if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
      if (a.userId === meeting.hostId) return -1;
      if (b.userId === meeting.hostId) return 1;
      return a.displayName.localeCompare(b.displayName);
    });

    return q
      ? list.filter(
          (p) =>
            p.displayName.toLowerCase().includes(q) ||
            p.role.toLowerCase().includes(q),
        )
      : list;
  }, [liveMembers, meeting, peopleQuery]);

  if (!activeTab) return null;

  const totalPeople = Math.max(
    liveMembers.length,
    meeting.participants?.length ?? 0,
    1,
  );

  async function handleChatSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    await onSendMessage(trimmed);
    setChatInput("");
  }

  async function copyInvite() {
    await navigator.clipboard.writeText(meeting.inviteLink);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <aside className="flex h-full min-h-[420px] flex-col rounded-2xl border border-white/10 bg-[#0A261E] p-4 text-[#FFF8E9] shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectTab("chat")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "chat"
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "text-[#FFF8E9]/75 hover:bg-white/10"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            In-call messages
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("participants")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === "participants"
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "text-[#FFF8E9]/75 hover:bg-white/10"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            People ({totalPeople})
          </button>
          <button
            type="button"
            onClick={() => onSelectTab("details")}
            aria-label="Meeting details"
            className={`inline-flex items-center gap-1 rounded-full p-1.5 text-xs font-semibold transition-colors ${
              activeTab === "details"
                ? "bg-[#FFBF32] text-[#003B2B]"
                : "text-[#FFF8E9]/75 hover:bg-white/10"
            }`}
          >
            <Info className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="rounded-full p-1.5 text-[#FFF8E9]/70 hover:bg-white/10 hover:text-[#FFF8E9]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {activeTab === "chat" && (
        <div className="mt-3 flex flex-1 flex-col justify-between gap-3 overflow-hidden">
          <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
            {messages.length === 0 ? (
              <div className="rounded-xl bg-white/5 p-4 text-center text-xs text-[#FFF8E9]/65">
                {chatError ||
                  "Messages can only be seen by people in this call."}
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-xl bg-white/5 px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-[#FFF8E9]/60">
                    <span className="font-bold text-[#08BFA8]">
                      {msg.senderName || "Participant"}
                    </span>
                    <span>
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[#FFF8E9]/95">
                    {msg.content}
                  </p>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => void handleChatSubmit(e)}
            className="flex items-center gap-2 rounded-full border border-white/15 bg-[#00271C] px-3 py-1.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Send a message to everyone"
              maxLength={2000}
              className="flex-1 bg-transparent px-1 py-1 text-xs text-[#FFF8E9] placeholder:text-[#FFF8E9]/45 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sendingMessage || !chatInput.trim()}
              aria-label="Send message"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#08BFA8] text-[#003B2B] transition-colors hover:bg-[#07a994] disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {activeTab === "participants" && (
        <div className="mt-3 flex flex-1 flex-col gap-3 overflow-hidden">
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#00271C] px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[#FFF8E9]/50" />
            <input
              type="text"
              value={peopleQuery}
              onChange={(e) => setPeopleQuery(e.target.value)}
              placeholder={`Search ${totalPeople} participants...`}
              className="flex-1 bg-transparent text-xs text-[#FFF8E9] placeholder:text-[#FFF8E9]/45 focus:outline-none"
            />
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto pr-1">
            {mergedPeople.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#FFF8E9]/60">
                No participants match &ldquo;{peopleQuery}&rdquo;.
              </p>
            ) : (
              mergedPeople.map((p) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#003B2B] text-[11px] font-bold text-[#FFBF32]">
                      {p.displayName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <p className="font-semibold text-[#FFF8E9]">
                        {p.displayName}
                        {p.userId === currentUserId ? " (You)" : ""}
                      </p>
                      <p className="text-[10px] uppercase tracking-wider text-[#08BFA8]">
                        {p.role} •{" "}
                        {p.isLive
                          ? "In the call"
                          : p.leftAt
                            ? "Left"
                            : "Joined"}
                      </p>
                    </div>
                  </div>
                  {isHost && p.userId !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => void onRemoveParticipant(p.userId)}
                      title="Remove from meeting"
                      className="rounded-lg bg-red-500/20 p-1.5 text-red-300 hover:bg-red-500/35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "details" && (
        <div className="mt-4 space-y-4 text-xs">
          <div>
            <p className="font-bold uppercase tracking-wider text-[#FFBF32]">
              Joining info
            </p>
            <p className="mt-2 break-all rounded-xl bg-white/5 p-3 font-mono text-[11px] text-[#FFF8E9]/90">
              {meeting.inviteLink}
            </p>
            <button
              type="button"
              onClick={() => void copyInvite()}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#08BFA8] px-4 py-2 font-bold text-[#003B2B] hover:bg-[#07a994]"
            >
              {copiedCode ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedCode ? "Copied joining info" : "Copy joining info"}
            </button>
          </div>
          {meeting.description && (
            <div className="border-t border-white/10 pt-3">
              <p className="font-bold uppercase tracking-wider text-[#FFF8E9]/60">
                Agenda
              </p>
              <p className="mt-1 whitespace-pre-wrap text-[#FFF8E9]/85">
                {meeting.description}
              </p>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
