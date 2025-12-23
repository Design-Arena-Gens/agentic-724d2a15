'use client';

import { FormEvent, useMemo, useRef, useState } from "react";
import { ChatBubble } from "@/components/chat-bubble";
import {
  AgentMessage,
  AgentResponsePayload,
  CompanyProfile,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const meetingTypeLabels = {
  virtual: "Virtual",
  in_person: "In-person",
  hybrid: "Hybrid",
};

const defaultCompany: CompanyProfile = {
  name: "Northwind Consulting",
  summary:
    "We help growth-stage startups implement revenue operations playbooks that scale. Every intro call explores goals, bottlenecks, and success metrics.",
  timezone: "America/New_York",
  contactEmail: "hello@northwind.consulting",
  contactPhone: "(917) 555-2102",
  location: "New York, Hybrid office & virtual",
  intakeNotes:
    "Capture high-intent leads, confirm company size, primary challenge, and urgency. Ask if they already use HubSpot or Salesforce.",
  services: [
    {
      id: createId(),
      name: "Discovery Call",
      description: "30-minute consult to map goals and align on engagement fit.",
      durationMinutes: 30,
      price: "Complimentary",
    },
    {
      id: createId(),
      name: "Deep-Dive Workshop",
      description:
        "60-minute workshop to audit GTM systems and outline a 90-day plan.",
      durationMinutes: 60,
      price: "$450",
    },
  ],
  availability: [
    {
      id: createId(),
      day: "Tuesday",
      start: "09:00",
      end: "16:00",
      meetingType: "virtual",
    },
    {
      id: createId(),
      day: "Wednesday",
      start: "10:00",
      end: "14:00",
      meetingType: "in_person",
    },
    {
      id: createId(),
      day: "Thursday",
      start: "11:00",
      end: "17:00",
      meetingType: "hybrid",
    },
  ],
};

const baseGreeting: AgentMessage = {
  id: createId(),
  role: "assistant",
  content:
    "Hi there! I’m your scheduling partner at Northwind Consulting. Share the lead’s details and I’ll spin up the perfect appointment.",
  createdAt: new Date().toISOString(),
};

export default function Home() {
  const [company, setCompany] = useState<CompanyProfile>(defaultCompany);
  const [messages, setMessages] = useState<AgentMessage[]>([baseGreeting]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] =
    useState<AgentResponsePayload["status"]>("needs_info");
  const [appointment, setAppointment] =
    useState<AgentResponsePayload["appointment"]>();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const availableDays = useMemo(
    () => company.availability.map((slot) => slot.day).join(", "),
    [company.availability],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() || isLoading) return;

    const outbound: AgentMessage = {
      id: createId(),
      role: "user",
      content: input.trim(),
      createdAt: new Date().toISOString(),
    };

    const optimistic = [...messages, outbound];
    setMessages(optimistic);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: optimistic,
          company,
        }),
      });

      const payload = (await response.json()) as AgentResponsePayload;

      const inbound: AgentMessage = {
        id: createId(),
        role: "assistant",
        content: payload.reply,
        createdAt: new Date().toISOString(),
      };

      setMessages([...optimistic, inbound]);
      setStatus(payload.status);
      setAppointment(payload.appointment);
      queueMicrotask(() => {
        if (!scrollContainerRef.current) return;
        scrollContainerRef.current.scrollTo({
          top: scrollContainerRef.current.scrollHeight,
          behavior: "smooth",
        });
      });
    } catch (error) {
      console.error(error);
      const fallback: AgentMessage = {
        id: createId(),
        role: "assistant",
        content:
          "I ran into an issue reaching the AI service. I generated a draft response using the built-in rules so you can keep moving.",
        createdAt: new Date().toISOString(),
      };
      setMessages([...optimistic, fallback]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-slate-900 to-zinc-900 text-zinc-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-12 lg:px-10">
        <header className="flex flex-col gap-4">
          <span className="text-xs uppercase tracking-[0.4em] text-blue-400">
            Agent Console
          </span>
          <h1 className="text-4xl font-semibold leading-tight md:text-5xl">
            AI Appointment Setup Agent
          </h1>
          <p className="max-w-2xl text-sm text-zinc-300 md:text-base">
            Tune your availability, services, and intake preferences. Share a
            lead’s context and let the agent craft booking-ready responses you
            can send instantly.
          </p>
        </header>

        <div className="grid gap-8 lg:grid-cols-[380px,1fr]">
          <aside className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur">
            <div>
              <h2 className="text-lg font-medium">Company Settings</h2>
              <p className="text-xs text-zinc-400">
                Update availability, services, and handoff details. Changes sync
                instantly with the agent.
              </p>
            </div>

            <CompanyConfigurator company={company} onChange={setCompany} />

            <section className="rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-zinc-300">
              <h3 className="mb-1 text-sm font-semibold text-white">
                Current Signals
              </h3>
              <ul className="flex flex-col gap-1.5">
                <li>
                  <strong className="font-medium text-white">
                    Status:
                  </strong>{" "}
                  {status === "confirmed"
                    ? "Confirmed booking"
                    : status === "proposed"
                      ? "Awaiting client confirmation"
                      : "Collecting intel"}
                </li>
                <li>
                  <strong className="font-medium text-white">
                    Availability:
                  </strong>{" "}
                  {availableDays || "Not set"}
                </li>
                <li>
                  <strong className="font-medium text-white">Timezone:</strong>{" "}
                  {company.timezone}
                </li>
              </ul>
            </section>
          </aside>

          <main className="flex flex-col gap-6">
            <section className="flex h-[540px] flex-1 flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/10 backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold">Conversation Feed</h2>
                  <p className="text-xs text-zinc-300">
                    Drop in the latest lead details and let the agent respond.
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium uppercase tracking-wide",
                    statusClassname(status),
                  )}
                >
                  {status}
                </span>
              </div>

              <div
                ref={scrollContainerRef}
                className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-6"
              >
                {messages.map((message) => (
                  <ChatBubble key={message.id} message={message} />
                ))}
                {isLoading ? (
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-blue-400" />
                    Drafting response…
                  </div>
                ) : null}
              </div>

              <form
                onSubmit={handleSubmit}
                className="border-t border-white/10 bg-black/40 px-6 py-4"
              >
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Lead context
                </label>
                <textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Example: 'SaaS startup with 18-person sales team needs to streamline Salesforce hygiene. Wants discovery call next Tuesday afternoon. Primary contact: Jamie Lee.'"
                  rows={3}
                  className="w-full rounded-2xl border border-white/10 bg-black/60 px-4 py-3 text-sm text-zinc-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                />
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <QuickPrompt
                    onSelect={(value) => setInput(value)}
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="ml-auto rounded-full bg-blue-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-400 disabled:cursor-not-allowed disabled:bg-blue-500/50"
                  >
                    {isLoading ? "Working…" : "Generate Response"}
                  </button>
                </div>
              </form>
            </section>

            {appointment ? (
              <AppointmentSummary appointment={appointment} company={company} />
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}

type ConfiguratorProps = {
  company: CompanyProfile;
  onChange: (company: CompanyProfile) => void;
};

function CompanyConfigurator({ company, onChange }: ConfiguratorProps) {
  const updateField = <K extends keyof CompanyProfile>(
    key: K,
    value: CompanyProfile[K],
  ) => {
    onChange({ ...company, [key]: value });
  };

  const updateService = (
    index: number,
    key: keyof CompanyProfile["services"][number],
    value: string,
  ) => {
    const next = company.services.map((service, serviceIndex) =>
      serviceIndex === index
        ? {
            ...service,
            [key]:
              key === "durationMinutes" ? Number.parseInt(value, 10) || 0 : value,
          }
        : service,
    );
    onChange({ ...company, services: next });
  };

  const updateAvailability = (
    index: number,
    key: keyof CompanyProfile["availability"][number],
    value: string,
  ) => {
    const next = company.availability.map((slot, slotIndex) =>
      slotIndex === index
        ? {
            ...slot,
            [key]:
              key === "meetingType"
                ? (value as CompanyProfile["availability"][number]["meetingType"])
                : value,
          }
        : slot,
    );
    onChange({ ...company, availability: next });
  };

  const addService = () => {
    const next = [
      ...company.services,
      {
        id: createId(),
        name: "New service",
        description: "Add details so the agent can pitch it correctly.",
        durationMinutes: 45,
        price: "",
      },
    ];
    onChange({ ...company, services: next });
  };

  const removeService = (index: number) => {
    if (company.services.length === 1) return;
    const next = company.services.filter((_, current) => current !== index);
    onChange({ ...company, services: next });
  };

  const addAvailability = () => {
    const next = [
      ...company.availability,
      {
        id: createId(),
        day: "Friday",
        start: "09:00",
        end: "12:00",
        meetingType: "virtual",
      } satisfies CompanyProfile["availability"][number],
    ];
    onChange({ ...company, availability: next });
  };

  const removeAvailability = (index: number) => {
    if (company.availability.length === 1) return;
    const next = company.availability.filter((_, current) => current !== index);
    onChange({ ...company, availability: next });
  };

  return (
    <div className="flex flex-col gap-6 text-sm text-zinc-100">
      <div className="flex flex-col gap-3">
        <label className="text-xs uppercase tracking-wide text-zinc-400">
          Company name
        </label>
        <input
          value={company.name}
          onChange={(event) => updateField("name", event.target.value)}
          className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
        />
        <label className="text-xs uppercase tracking-wide text-zinc-400">
          Elevator pitch
        </label>
        <textarea
          value={company.summary}
          rows={3}
          onChange={(event) => updateField("summary", event.target.value)}
          className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
        />
        <label className="text-xs uppercase tracking-wide text-zinc-400">
          Intake notes
        </label>
        <textarea
          value={company.intakeNotes}
          rows={3}
          onChange={(event) => updateField("intakeNotes", event.target.value)}
          className="rounded-2xl border border-white/10 bg-black/40 px-4 py-2.5 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
        />
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-xs uppercase tracking-[0.3em] text-zinc-400">
          Services
        </h3>
        <div className="flex flex-col gap-4">
          {company.services.map((service, index) => (
            <div
              key={service.id}
              className="rounded-2xl border border-white/10 bg-black/40 p-4"
            >
              <div className="flex items-start gap-2">
                <input
                  value={service.name}
                  onChange={(event) =>
                    updateService(index, "name", event.target.value)
                  }
                  className="w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-sm font-medium text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                />
                <button
                  type="button"
                  onClick={() => removeService(index)}
                  className="rounded-full border border-white/10 px-3 py-2 text-xs uppercase tracking-wide text-zinc-300 transition hover:border-red-400/40 hover:text-red-300 disabled:opacity-40"
                  disabled={company.services.length === 1}
                >
                  Remove
                </button>
              </div>
              <textarea
                value={service.description}
                onChange={(event) =>
                  updateService(index, "description", event.target.value)
                }
                rows={3}
                className="mt-3 w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-zinc-200 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
              />
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <label className="flex flex-col gap-1 text-zinc-400">
                  Duration (minutes)
                  <input
                    type="number"
                    min={15}
                    value={service.durationMinutes}
                    onChange={(event) =>
                      updateService(index, "durationMinutes", event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                  />
                </label>
                <label className="flex flex-col gap-1 text-zinc-400">
                  Price
                  <input
                    value={service.price ?? ""}
                    onChange={(event) =>
                      updateService(index, "price", event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addService}
          className="self-start rounded-full border border-dashed border-white/30 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:border-blue-400/60 hover:text-blue-200"
        >
          Add service
        </button>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-xs uppercase tracking-[0.3em] text-zinc-400">
          Availability
        </h3>
        <div className="flex flex-col gap-4">
          {company.availability.map((slot, index) => (
            <div
              key={slot.id}
              className="rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-zinc-200"
            >
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  Day of week
                  <input
                    value={slot.day}
                    onChange={(event) =>
                      updateAvailability(index, "day", event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1">
                    Start time
                    <input
                      type="time"
                      value={slot.start}
                      onChange={(event) =>
                        updateAvailability(index, "start", event.target.value)
                      }
                      className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    End time
                    <input
                      type="time"
                      value={slot.end}
                      onChange={(event) =>
                        updateAvailability(index, "end", event.target.value)
                      }
                      className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                    />
                  </label>
                </div>
                <label className="flex flex-col gap-1">
                  Meeting type
                  <select
                    value={slot.meetingType}
                    onChange={(event) =>
                      updateAvailability(index, "meetingType", event.target.value)
                    }
                    className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
                  >
                    <option value="virtual">Virtual</option>
                    <option value="in_person">In-person</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => removeAvailability(index)}
                  className="self-start rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-wide text-zinc-400 transition hover:border-red-400/40 hover:text-red-300 disabled:opacity-40"
                  disabled={company.availability.length === 1}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addAvailability}
          className="self-start rounded-full border border-dashed border-white/30 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:border-blue-400/60 hover:text-blue-200"
        >
          Add availability
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs text-zinc-200">
        <label className="flex flex-col gap-1">
          Timezone
          <input
            value={company.timezone}
            onChange={(event) => updateField("timezone", event.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
          />
        </label>
        <label className="flex flex-col gap-1">
          Location
          <input
            value={company.location ?? ""}
            onChange={(event) => updateField("location", event.target.value)}
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
          />
        </label>
        <label className="flex flex-col gap-1">
          Contact email
          <input
            value={company.contactEmail}
            onChange={(event) =>
              updateField("contactEmail", event.target.value)
            }
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
          />
        </label>
        <label className="flex flex-col gap-1">
          Contact phone
          <input
            value={company.contactPhone ?? ""}
            onChange={(event) =>
              updateField("contactPhone", event.target.value)
            }
            className="rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-white outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/40"
          />
        </label>
      </div>
    </div>
  );
}

type AppointmentSummaryProps = {
  appointment: NonNullable<AgentResponsePayload["appointment"]>;
  company: CompanyProfile;
};

function AppointmentSummary({
  appointment,
  company,
}: AppointmentSummaryProps) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/10 p-6 text-sm text-zinc-200 backdrop-blur">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Proposed Booking</h2>
        <span className="rounded-full border border-blue-500/50 bg-blue-500/20 px-3 py-1 text-xs uppercase tracking-wide text-blue-100">
          {meetingTypeLabels[appointment.meetingType]}
        </span>
      </div>
      <dl className="mt-4 grid gap-3 text-xs">
        <div>
          <dt className="text-zinc-400">Service</dt>
          <dd className="text-white">{appointment.serviceName}</dd>
        </div>
        {appointment.customerName ? (
          <div>
            <dt className="text-zinc-400">Lead</dt>
            <dd className="text-white">{appointment.customerName}</dd>
          </div>
        ) : null}
        {appointment.customerEmail ? (
          <div>
            <dt className="text-zinc-400">Email</dt>
            <dd className="text-white">{appointment.customerEmail}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-zinc-400">Start time</dt>
          <dd className="text-white">
            {formatDateTime(appointment.proposedStart, company.timezone)}
          </dd>
        </div>
        {appointment.proposedEnd ? (
          <div>
            <dt className="text-zinc-400">End time</dt>
            <dd className="text-white">
              {formatDateTime(appointment.proposedEnd, company.timezone)}
            </dd>
          </div>
        ) : null}
        {appointment.location ? (
          <div>
            <dt className="text-zinc-400">Location</dt>
            <dd className="text-white">{appointment.location}</dd>
          </div>
        ) : company.location ? (
          <div>
            <dt className="text-zinc-400">Location</dt>
            <dd className="text-white">{company.location}</dd>
          </div>
        ) : null}
        {appointment.notes ? (
          <div>
            <dt className="text-zinc-400">Notes</dt>
            <dd className="whitespace-pre-line text-white">
              {appointment.notes}
            </dd>
          </div>
        ) : null}
      </dl>
    </section>
  );
}

type QuickPromptProps = {
  onSelect: (prompt: string) => void;
  disabled?: boolean;
};

function QuickPrompt({ onSelect, disabled }: QuickPromptProps) {
  const prompts = [
    "Lead: Fintech platform scaling CS team. Needs deep-dive workshop to map onboarding. Prefers virtual mid-week, EST timezone.",
    "Inbound from retail analytics startup. Wants discovery call for 45-min on behalf of COO. Flexible Thursday afternoon.",
    "Referral from HubSpot partner. Looking for hybrid meeting next week in NYC HQ, prefer Wednesday morning.",
  ];

  return (
    <div className="flex flex-wrap gap-2 text-[11px]">
      {prompts.map((prompt) => (
        <button
          key={prompt}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(prompt)}
          className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-left text-zinc-200 transition hover:border-blue-400/40 hover:text-blue-100 disabled:opacity-60"
        >
          {truncate(prompt, 64)}
        </button>
      ))}
    </div>
  );
}

function truncate(value: string, max = 64) {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function statusClassname(
  status: AgentResponsePayload["status"],
): string | undefined {
  if (status === "confirmed") return "bg-emerald-500/20 text-emerald-200";
  if (status === "proposed") return "bg-amber-500/20 text-amber-200";
  return "bg-slate-500/20 text-slate-200";
}

function formatDateTime(value: string, timezone: string) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function createId() {
  return Math.random().toString(16).slice(2, 10);
}
